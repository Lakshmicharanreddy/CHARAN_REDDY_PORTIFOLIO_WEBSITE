import {
  AUTHORIZED_ADMIN_EMAIL,
  getSupabaseClient,
} from "./supabaseClient";

export const RESUME_BUCKET = "resumes";
export const MAX_RESUME_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB
export const SIGNED_URL_TTL_SECONDS = 3600; // 1 hour temporary signed URL

export interface PublishedResumeMetadata {
  filePath: string;
  fileName: string;
  fileSizeBytes: number;
  mimeType: string;
  uploadedAt: string;
  publicUrl: string;
}

interface ResumeSettingsRow {
  id: number;
  file_path: string;
  file_name: string;
  file_size_bytes: number;
  mime_type: string;
  uploaded_at: string;
}

/**
 * Client-side UI convenience check only.
 * Server-side Supabase RLS policies remain the authoritative authorization boundary.
 */
export function isAuthorizedAdminEmail(email: string | undefined | null): boolean {
  if (!email) return false;
  if (!AUTHORIZED_ADMIN_EMAIL) return true;
  return email.trim().toLowerCase() === AUTHORIZED_ADMIN_EMAIL;
}

/**
 * Validates that a File is a genuine PDF within the maximum size limit.
 */
export async function validateResumePdf(file: File): Promise<string | null> {
  const lowerName = file.name.toLowerCase();
  if (!lowerName.endsWith(".pdf")) {
    return "File must have a .pdf extension.";
  }
  if (file.type && file.type !== "application/pdf") {
    return "Only PDF files (application/pdf) are allowed.";
  }
  if (file.size <= 0) {
    return "Selected file is empty.";
  }
  if (file.size > MAX_RESUME_SIZE_BYTES) {
    return "Resume PDF must be 10 MB or smaller.";
  }

  // Verify %PDF- magic header
  try {
    const headerBuffer = await file.slice(0, 5).arrayBuffer();
    const header = new TextDecoder().decode(headerBuffer);
    if (header !== "%PDF-") {
      return "Selected file does not have a valid PDF signature.";
    }
  } catch {
    return "Unable to read the selected file.";
  }

  return null;
}

export async function fetchPublishedResume(): Promise<PublishedResumeMetadata | null> {
  const supabase = getSupabaseClient();
  if (!supabase) return null;

  const { data, error } = await supabase
    .from("resume_settings")
    .select("id, file_path, file_name, file_size_bytes, mime_type, uploaded_at")
    .eq("id", 1)
    .maybeSingle<ResumeSettingsRow>();

  if (error || !data) {
    return null;
  }

  const { data: signedData, error: signedError } = await supabase.storage
    .from(RESUME_BUCKET)
    .createSignedUrl(data.file_path, SIGNED_URL_TTL_SECONDS);

  if (signedError || !signedData?.signedUrl) {
    return null;
  }

  return {
    filePath: data.file_path,
    fileName: data.file_name,
    fileSizeBytes: Number(data.file_size_bytes),
    mimeType: data.mime_type,
    uploadedAt: data.uploaded_at,
    publicUrl: signedData.signedUrl,
  };
}

/**
 * Safe replacement flow:
 * 1. Validate PDF file.
 * 2. Upload new PDF to a unique path in Storage.
 * 3. Verify the uploaded object exists in Storage.
 * 4. Atomically update resume_settings (id = 1) to point to the new file.
 * 5. Best-effort cleanup of the previous Storage object.
 *
 * If upload or verification fails, the previously published resume remains intact.
 */
export async function uploadAndPublishResume(
  file: File,
  previousFilePath?: string | null
): Promise<PublishedResumeMetadata> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    throw new Error("Supabase is not configured.");
  }

  const validationError = await validateResumePdf(file);
  if (validationError) {
    throw new Error(validationError);
  }

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user || !isAuthorizedAdminEmail(user.email)) {
    throw new Error("Unauthorized: only the authorized admin account can publish resumes.");
  }

  const sanitizedName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
  const newPath = `published/${Date.now()}-${sanitizedName}`;

  const { error: uploadError } = await supabase.storage
    .from(RESUME_BUCKET)
    .upload(newPath, file, {
      cacheControl: "3600",
      contentType: "application/pdf",
      upsert: false,
    });

  if (uploadError) {
    throw new Error(`Upload failed: ${uploadError.message}`);
  }

  // Verify the uploaded file is listed in the bucket before switching the public pointer
  const fileSegment = newPath.split("/").pop() ?? "";
  const { data: listed, error: listError } = await supabase.storage
    .from(RESUME_BUCKET)
    .list("published", { search: fileSegment, limit: 5 });

  const verifiedExists = Boolean(
    !listError && listed?.some((item) => item.name === fileSegment)
  );

  if (!verifiedExists) {
    // Clean up unverified partial artifact if any
    await supabase.storage.from(RESUME_BUCKET).remove([newPath]);
    throw new Error("Upload verification failed. Previous published resume was preserved.");
  }

  const uploadedAt = new Date().toISOString();
  const { error: upsertError } = await supabase.from("resume_settings").upsert(
    {
      id: 1,
      file_path: newPath,
      file_name: file.name,
      file_size_bytes: file.size,
      mime_type: "application/pdf",
      uploaded_at: uploadedAt,
      updated_by: user.id,
    },
    { onConflict: "id" }
  );

  if (upsertError) {
    // Roll back newly uploaded unreferenced file; old published resume remains live
    await supabase.storage.from(RESUME_BUCKET).remove([newPath]);
    throw new Error(
      `Failed to update published resume reference: ${upsertError.message}. Previous resume preserved.`
    );
  }

  // Best-effort removal of superseded file after pointer switch
  if (previousFilePath && previousFilePath !== newPath) {
    await supabase.storage.from(RESUME_BUCKET).remove([previousFilePath]);
  }

  const { data: signedData, error: signedError } = await supabase.storage
    .from(RESUME_BUCKET)
    .createSignedUrl(newPath, SIGNED_URL_TTL_SECONDS);

  if (signedError || !signedData?.signedUrl) {
    throw new Error(
      "Resume published, but temporary download URL generation failed."
    );
  }

  return {
    filePath: newPath,
    fileName: file.name,
    fileSizeBytes: file.size,
    mimeType: "application/pdf",
    uploadedAt,
    publicUrl: signedData.signedUrl,
  };
}

export async function deletePublishedResume(filePath: string): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    throw new Error("Supabase is not configured.");
  }

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user || !isAuthorizedAdminEmail(user.email)) {
    throw new Error("Unauthorized: only the authorized admin account can delete resumes.");
  }

  const { error: deleteMetaError } = await supabase
    .from("resume_settings")
    .delete()
    .eq("id", 1);

  if (deleteMetaError) {
    throw new Error(`Failed to remove resume record: ${deleteMetaError.message}`);
  }

  const { error: storageDeleteError } = await supabase.storage
    .from(RESUME_BUCKET)
    .remove([filePath]);

  if (storageDeleteError) {
    throw new Error(
      `Published reference removed, but storage cleanup failed: ${storageDeleteError.message}`
    );
  }
}
