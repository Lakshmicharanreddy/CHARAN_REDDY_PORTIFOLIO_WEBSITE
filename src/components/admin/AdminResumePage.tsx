import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import type { Session } from "@supabase/supabase-js";
import {
  getSupabaseClient,
  isSupabaseConfigured,
} from "../../lib/supabaseClient";
import {
  deletePublishedResume,
  fetchPublishedResume,
  isAuthorizedAdminEmail,
  uploadAndPublishResume,
  validateResumePdf,
  type PublishedResumeMetadata,
} from "../../lib/resumeService";

type AuthMode = "login" | "reset-request" | "recovery-update";

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatUploadDate(iso: string): string {
  try {
    return new Date(iso).toLocaleString(undefined, {
      dateStyle: "medium",
      timeStyle: "short",
    });
  } catch {
    return iso;
  }
}

export function AdminResumePage() {
  const supabase = getSupabaseClient();

  const [session, setSession] = useState<Session | null>(null);
  const [authLoading, setAuthLoading] = useState(Boolean(supabase));
  const [authMode, setAuthMode] = useState<AuthMode>("login");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [submittingAuth, setSubmittingAuth] = useState(false);

  const [publishedResume, setPublishedResume] =
    useState<PublishedResumeMetadata | null>(null);
  const [loadingResume, setLoadingResume] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadResume = useCallback(async () => {
    setLoadingResume(true);
    try {
      const data = await fetchPublishedResume();
      setPublishedResume(data);
    } finally {
      setLoadingResume(false);
    }
  }, []);

  useEffect(() => {
    if (!supabase) return;

    let mounted = true;
    void supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      setSession(data.session);
      setAuthLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!mounted) return;
      setSession(nextSession);
      if (event === "PASSWORD_RECOVERY") {
        setAuthMode("recovery-update");
        setAuthNotice("Enter a new password for your admin account.");
        setAuthError(null);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [supabase]);

  useEffect(() => {
    if (session && isAuthorizedAdminEmail(session.user.email)) {
      void loadResume();
    }
  }, [session, loadResume]);

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    setAuthError(null);
    setAuthNotice(null);
    setSubmittingAuth(true);

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) {
        setAuthError(error.message);
      } else {
        setPassword("");
      }
    } finally {
      setSubmittingAuth(false);
    }
  };

  const handlePasswordResetRequest = async (e: FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    setAuthError(null);
    setAuthNotice(null);
    setSubmittingAuth(true);

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/admin`,
      });
      if (error) {
        setAuthError(error.message);
      } else {
        setAuthNotice(
          "If that account exists, a password reset link has been sent."
        );
      }
    } finally {
      setSubmittingAuth(false);
    }
  };

  const handleRecoveryPasswordUpdate = async (e: FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    setAuthError(null);
    setAuthNotice(null);
    setSubmittingAuth(true);

    try {
      const { error } = await supabase.auth.updateUser({
        password: newPassword,
      });
      if (error) {
        setAuthError(error.message);
      } else {
        setNewPassword("");
        setAuthMode("login");
        setAuthNotice("Password updated. You are signed in.");
      }
    } finally {
      setSubmittingAuth(false);
    }
  };

  const handleSignOut = async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setPublishedResume(null);
    setSelectedFile(null);
    setConfirmingDelete(false);
    setActionError(null);
    setActionSuccess(null);
  };

  const handleFileChange = async (file: File | null) => {
    setActionError(null);
    setActionSuccess(null);
    if (!file) {
      setSelectedFile(null);
      return;
    }
    const validationErr = await validateResumePdf(file);
    if (validationErr) {
      setSelectedFile(null);
      setActionError(validationErr);
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }
    setSelectedFile(file);
  };

  const handleUploadOrReplace = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedFile) return;

    setActionError(null);
    setActionSuccess(null);
    setUploading(true);

    try {
      const updated = await uploadAndPublishResume(
        selectedFile,
        publishedResume?.filePath
      );
      setPublishedResume(updated);
      setSelectedFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      setActionSuccess(
        publishedResume
          ? `Replaced published resume with ${updated.fileName}.`
          : `Published ${updated.fileName}.`
      );
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Failed to publish resume."
      );
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async () => {
    if (!publishedResume) return;
    setActionError(null);
    setActionSuccess(null);
    setDeleting(true);

    try {
      await deletePublishedResume(publishedResume.filePath);
      setPublishedResume(null);
      setConfirmingDelete(false);
      setActionSuccess("Published resume deleted.");
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Failed to delete resume."
      );
    } finally {
      setDeleting(false);
    }
  };

  const isAuthorized = session ? isAuthorizedAdminEmail(session.user.email) : false;

  return (
    <div
      data-admin-route="active"
      className="min-h-screen w-full overflow-y-auto bg-[#FAF8F4] text-[#141416] selection:bg-[#141416] selection:text-[#FAF8F4]"
    >
      <header className="border-b border-[#E6E1D6] bg-[#FAF8F4]">
        <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-3 px-5 py-4 sm:px-8">
          <div>
            <div className="font-mono text-[11px] font-semibold tracking-[0.18em] text-[#B45309] uppercase">
              PRIVATE ADMIN · RESUME MANAGER
            </div>
            <h1 className="mt-0.5 text-lg font-semibold tracking-tight text-[#141416]">
              Resume Publishing Console
            </h1>
          </div>

          {session && (
            <div className="flex items-center gap-3">
              <span className="hidden font-mono text-xs text-[#52525B] sm:inline">
                {session.user.email}
              </span>
              <button
                type="button"
                onClick={() => void handleSignOut()}
                className="min-h-[38px] cursor-pointer border border-[#E6E1D6] bg-white px-3.5 py-1.5 font-mono text-xs text-[#141416] transition hover:border-[#B45309] hover:text-[#92400E]"
              >
                Sign Out
              </button>
            </div>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-3xl space-y-8 px-5 py-10 sm:px-8">
        {!isSupabaseConfigured ? (
          <section className="border border-[#E6E1D6] bg-white p-6 sm:p-8">
            <div className="font-mono text-[11px] font-semibold tracking-[0.16em] text-[#B45309] uppercase">
              SETUP REQUIRED
            </div>
            <h2 className="mt-1.5 text-lg font-semibold text-[#141416]">
              Supabase Configuration Required
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#52525B]">
              Sign-in and PDF upload/management controls are hidden until
              Supabase environment variables are configured for this
              environment.
            </p>
            <ol className="mt-4 list-decimal space-y-1.5 pl-5 text-sm text-[#27272A]">
              <li>
                Create <code className="bg-[#F3EFE8] px-1.5 py-0.5 font-mono text-xs">.env.local</code> in{" "}
                <code className="bg-[#F3EFE8] px-1.5 py-0.5 font-mono text-xs">my-portfolio/</code> with{" "}
                <code className="bg-[#F3EFE8] px-1.5 py-0.5 font-mono text-xs">VITE_SUPABASE_URL</code>,{" "}
                <code className="bg-[#F3EFE8] px-1.5 py-0.5 font-mono text-xs">VITE_SUPABASE_ANON_KEY</code>, and{" "}
                <code className="bg-[#F3EFE8] px-1.5 py-0.5 font-mono text-xs">VITE_ADMIN_EMAIL</code>.
              </li>
              <li>
                Run <code className="bg-[#F3EFE8] px-1.5 py-0.5 font-mono text-xs">supabase/resume_setup.sql</code> in your Supabase SQL Editor (after replacing{" "}
                <code className="bg-[#F3EFE8] px-1.5 py-0.5 font-mono text-xs">REPLACE_WITH_ADMIN_EMAIL</code>).
              </li>
              <li>
                Disable public signups and create the single admin user in Supabase Authentication, then restart the app.
              </li>
            </ol>
          </section>
        ) : authLoading ? (
          <section className="border border-[#E6E1D6] bg-white p-6">
            <p className="font-mono text-xs text-[#52525B]">
              Checking session…
            </p>
          </section>
        ) : authMode === "recovery-update" && session ? (
          <section className="border border-[#E6E1D6] bg-white p-6 sm:p-8">
            <h2 className="text-xl font-semibold text-[#141416]">
              Set New Admin Password
            </h2>
            <form
              onSubmit={(e) => void handleRecoveryPasswordUpdate(e)}
              className="mt-5 space-y-4"
            >
              <div>
                <label
                  htmlFor="admin-new-password"
                  className="block font-mono text-xs tracking-[0.1em] text-[#52525B] uppercase"
                >
                  New Password
                </label>
                <input
                  id="admin-new-password"
                  type="password"
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="mt-1.5 w-full border border-[#E6E1D6] bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#141416] focus:border-[#B45309] focus:outline-none"
                />
              </div>

              {authError && (
                <p className="text-xs font-medium text-red-700">{authError}</p>
              )}
              {authNotice && (
                <p className="text-xs font-medium text-[#92400E]">
                  {authNotice}
                </p>
              )}

              <button
                type="submit"
                disabled={submittingAuth}
                className="min-h-[42px] cursor-pointer bg-[#141416] px-5 py-2 font-mono text-xs tracking-[0.1em] text-[#FAF8F4] uppercase transition hover:bg-[#92400E] disabled:opacity-60"
              >
                {submittingAuth ? "Updating…" : "Update Password"}
              </button>
            </form>
          </section>
        ) : !session ? (
          <section className="border border-[#E6E1D6] bg-white p-6 sm:p-8">
            <h2 className="text-xl font-semibold text-[#141416]">
              {authMode === "login" ? "Admin Sign In" : "Reset Admin Password"}
            </h2>
            <p className="mt-1.5 text-sm text-[#52525B]">
              {authMode === "login"
                ? "Sign in with the authorized administrator account."
                : "Enter the authorized administrator email to receive a password reset link."}
            </p>

            <form
              onSubmit={(e) =>
                void (authMode === "login"
                  ? handleLogin(e)
                  : handlePasswordResetRequest(e))
              }
              className="mt-6 space-y-4"
            >
              <div>
                <label
                  htmlFor="admin-email"
                  className="block font-mono text-xs tracking-[0.1em] text-[#52525B] uppercase"
                >
                  Email
                </label>
                <input
                  id="admin-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1.5 w-full border border-[#E6E1D6] bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#141416] focus:border-[#B45309] focus:outline-none"
                />
              </div>

              {authMode === "login" && (
                <div>
                  <label
                    htmlFor="admin-password"
                    className="block font-mono text-xs tracking-[0.1em] text-[#52525B] uppercase"
                  >
                    Password
                  </label>
                  <input
                    id="admin-password"
                    type="password"
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="mt-1.5 w-full border border-[#E6E1D6] bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#141416] focus:border-[#B45309] focus:outline-none"
                  />
                </div>
              )}

              {authError && (
                <p role="alert" className="text-xs font-medium text-red-700">
                  {authError}
                </p>
              )}
              {authNotice && (
                <p className="text-xs font-medium text-[#92400E]">
                  {authNotice}
                </p>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <button
                  type="submit"
                  disabled={submittingAuth}
                  className="min-h-[42px] cursor-pointer bg-[#141416] px-5 py-2 font-mono text-xs tracking-[0.1em] text-[#FAF8F4] uppercase transition hover:bg-[#92400E] disabled:opacity-60"
                >
                  {submittingAuth
                    ? "Processing…"
                    : authMode === "login"
                    ? "Sign In"
                    : "Send Reset Link"}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setAuthError(null);
                    setAuthNotice(null);
                    setAuthMode(
                      authMode === "login" ? "reset-request" : "login"
                    );
                  }}
                  className="cursor-pointer font-mono text-xs text-[#52525B] underline underline-offset-4 hover:text-[#141416]"
                >
                  {authMode === "login"
                    ? "Forgot password?"
                    : "Back to Sign In"}
                </button>
              </div>
            </form>
          </section>
        ) : !isAuthorized ? (
          <section className="border border-red-200 bg-white p-6">
            <h2 className="text-base font-semibold text-red-800">
              Unauthorized Account
            </h2>
            <p className="mt-2 text-sm text-[#52525B]">
              The signed-in account ({session.user.email}) is not authorized to
              manage published resumes.
            </p>
          </section>
        ) : (
          <>
            {/* Currently Published Resume */}
            <section className="border border-[#E6E1D6] bg-white p-6">
              <div className="font-mono text-[11px] font-semibold tracking-[0.16em] text-[#B45309] uppercase">
                PUBLISHED RESUME
              </div>

              {loadingResume ? (
                <p className="mt-3 font-mono text-xs text-[#52525B]">
                  Loading current resume…
                </p>
              ) : publishedResume ? (
                <div className="mt-4 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-4 border border-[#E6E1D6] bg-[#FAF8F4] p-4">
                    <div>
                      <div className="text-base font-semibold text-[#141416]">
                        {publishedResume.fileName}
                      </div>
                      <div className="mt-1 font-mono text-xs text-[#52525B]">
                        {formatFileSize(publishedResume.fileSizeBytes)} ·
                        Uploaded {formatUploadDate(publishedResume.uploadedAt)}
                      </div>
                    </div>

                    <a
                      href={publishedResume.publicUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[38px] items-center gap-1.5 border border-[#141416] bg-white px-3.5 py-1.5 font-mono text-xs text-[#141416] transition hover:bg-[#141416] hover:text-[#FAF8F4]"
                    >
                      <span>Open Published PDF</span>
                      <span aria-hidden="true">↗</span>
                    </a>
                  </div>

                  {!confirmingDelete ? (
                    <button
                      type="button"
                      onClick={() => setConfirmingDelete(true)}
                      className="min-h-[38px] cursor-pointer border border-red-300 bg-white px-4 py-1.5 font-mono text-xs text-red-700 transition hover:bg-red-50"
                    >
                      Delete Published Resume
                    </button>
                  ) : (
                    <div className="border border-red-300 bg-red-50 p-4">
                      <p className="text-sm font-medium text-red-900">
                        Confirm deletion of &ldquo;{publishedResume.fileName}
                        &rdquo;? Public visitors will no longer see a resume
                        download link until a new PDF is published.
                      </p>
                      <div className="mt-3 flex flex-wrap gap-2.5">
                        <button
                          type="button"
                          disabled={deleting}
                          onClick={() => void handleDelete()}
                          className="min-h-[38px] cursor-pointer bg-red-700 px-4 py-1.5 font-mono text-xs text-white transition hover:bg-red-800 disabled:opacity-60"
                        >
                          {deleting ? "Deleting…" : "Confirm Delete"}
                        </button>
                        <button
                          type="button"
                          disabled={deleting}
                          onClick={() => setConfirmingDelete(false)}
                          className="min-h-[38px] cursor-pointer border border-[#E6E1D6] bg-white px-4 py-1.5 font-mono text-xs text-[#141416]"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <p className="mt-3 text-sm text-[#52525B]">
                  No resume is currently published. Upload a PDF below to make
                  it available on the portfolio.
                </p>
              )}
            </section>

            {/* Upload / Replace Resume */}
            <section className="border border-[#E6E1D6] bg-white p-6">
              <div className="font-mono text-[11px] font-semibold tracking-[0.16em] text-[#B45309] uppercase">
                {publishedResume ? "REPLACE RESUME (PDF)" : "UPLOAD RESUME (PDF)"}
              </div>
              <p className="mt-1.5 text-sm text-[#52525B]">
                PDF files only (max 10 MB). When replacing, the new file is
                uploaded and verified before updating the published link.
              </p>

              <form
                onSubmit={(e) => void handleUploadOrReplace(e)}
                className="mt-5 space-y-4"
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/pdf,.pdf"
                  aria-label="Select PDF resume file"
                  onChange={(e) =>
                    void handleFileChange(e.target.files?.[0] ?? null)
                  }
                  className="block w-full border border-[#E6E1D6] bg-[#FAF8F4] p-2.5 text-sm text-[#141416] file:mr-4 file:border-0 file:bg-[#141416] file:px-4 file:py-2 file:font-mono file:text-xs file:text-[#FAF8F4] hover:file:bg-[#92400E]"
                />

                {selectedFile && (
                  <p className="font-mono text-xs text-[#52525B]">
                    Ready: {selectedFile.name} (
                    {formatFileSize(selectedFile.size)})
                  </p>
                )}

                {actionError && (
                  <p role="alert" className="text-xs font-medium text-red-700">
                    {actionError}
                  </p>
                )}
                {actionSuccess && (
                  <p className="text-xs font-medium text-emerald-800">
                    {actionSuccess}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={!selectedFile || uploading}
                  className="min-h-[42px] cursor-pointer bg-[#141416] px-5 py-2 font-mono text-xs tracking-[0.1em] text-[#FAF8F4] uppercase transition hover:bg-[#92400E] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {uploading
                    ? "Uploading & Verifying…"
                    : publishedResume
                    ? "Replace Published Resume"
                    : "Publish Resume"}
                </button>
              </form>
            </section>
          </>
        )}
      </main>
    </div>
  );
}
