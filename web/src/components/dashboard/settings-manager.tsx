"use client";

import { useActionState, useRef, useState, useTransition } from "react";
import { Camera, Copy, Trash } from "reicon-react";
import { toast } from "sonner";
import { logoutAction } from "@/server/actions/auth";
import { changePasswordAction, changeUsernameAction, deleteAccountAction, removeAvatarAction, updateAvatarAction, updatePublicProfileAction, type SettingsState } from "@/server/actions/settings";
import { UserAvatar } from "@/components/ui/user-avatar";

const initial: SettingsState = {};

async function resizeImage(file: File): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.readAsDataURL(file);
  });
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Failed to load image"));
    image.src = dataUrl;
  });
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable");
  const size = Math.min(img.width, img.height);
  const sx = (img.width - size) / 2;
  const sy = (img.height - size) / 2;
  ctx.drawImage(img, sx, sy, size, size, 0, 0, 256, 256);
  return canvas.toDataURL("image/webp", 0.85);
}

export function SettingsManager({ username, avatarUrl, createdAt, isPublic: initialPublic }: { username: string; avatarUrl: string | null; createdAt: string; isPublic: boolean }) {
  const [usernameState, usernameAction, usernamePending] = useActionState(changeUsernameAction, initial);
  const [passwordState, passwordAction, passwordPending] = useActionState(changePasswordAction, initial);
  const [deleteState, deleteAction, deletePending] = useActionState(deleteAccountAction, initial);
  const [avatarState, avatarAction, avatarPending] = useActionState(updateAvatarAction, initial);
  const [localAvatar, setLocalAvatar] = useState<string | null>(avatarUrl);
  const [avatarData, setAvatarData] = useState<string>("");
  const [removing, startRemove] = useTransition();
  const fileRef = useRef<HTMLInputElement>(null);
  const [autoSync, setAutoSync] = useState(true);
  const [ignoreShort, setIgnoreShort] = useState(true);
  const [isPublic, setIsPublic] = useState(initialPublic);

  async function onFileChange(file: File | undefined) {
    if (!file) return;
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
      toast.error("Use PNG, JPG, or WebP");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast.error("Image must be under 2MB");
      return;
    }
    try {
      const resized = await resizeImage(file);
      setLocalAvatar(resized);
      setAvatarData(resized);
    } catch {
      toast.error("Could not process image");
    }
  }

  return (
    <div className="h-full flex flex-col min-h-0 gap-4">
      <div className="shrink-0">
        <h1 className="text-2xl font-semibold text-gray-800">Settings</h1>
        <p className="text-sm text-gray-500 mt-1">Manage your Scrobbl profile, avatar, and account preferences.</p>
      </div>

      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-5 overflow-y-auto pr-1 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
        <div className="lg:col-span-7 bg-white rounded-[24px] p-6 border border-gray-100 shadow-sm flex flex-col justify-between gap-5">
          <div className="space-y-5">
            <div>
              <h2 className="text-base font-semibold text-gray-800">Profile</h2>
              <p className="text-xs text-gray-400 mt-0.5">Your avatar appears in the sidebar and dashboard header.</p>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center gap-4">
              <UserAvatar avatarUrl={localAvatar} username={username} size="lg" />
              <div className="space-y-2">
                <div className="flex flex-wrap gap-2">
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                    onChange={(e) => void onFileChange(e.target.files?.[0])}
                  />
                  <button type="button" onClick={() => fileRef.current?.click()} className="btn btn-sm bg-[#2A7A5D] hover:bg-[#23664E] text-white border-none rounded-full px-4">
                    <Camera weight="Filled" className="w-4 h-4" /> Upload photo
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setLocalAvatar(null);
                      setAvatarData("");
                      startRemove(async () => {
                        await removeAvatarAction();
                        toast.success("Photo removed");
                      });
                    }}
                    disabled={removing}
                    className="btn btn-sm bg-[#F7F8FA] text-gray-600 border border-gray-200 hover:bg-gray-100 rounded-full px-4"
                  >
                    <Trash weight="Filled" className="w-4 h-4" /> Remove
                  </button>
                </div>
                <p className="text-[11px] text-gray-400">PNG, JPG, or WebP. Automatically cropped to square.</p>
                <form action={avatarAction} className="flex items-center gap-2">
                  <input type="hidden" name="avatarUrl" value={avatarData} />
                  <button type="submit" disabled={avatarPending || !avatarData} className="btn btn-xs btn-outline rounded-full">Save photo</button>
                  {avatarState.error ? <span className="text-xs text-red-500">{avatarState.error}</span> : null}
                  {avatarState.success ? <span className="text-xs text-[#2A7A5D]">{avatarState.success}</span> : null}
                </form>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <form action={usernameAction} className="space-y-3">
                <div className="form-control">
                  <label className="label py-1" htmlFor="username"><span className="label-text text-gray-600">Username</span></label>
                  <input id="username" name="username" defaultValue={username} minLength={3} maxLength={32} required className="input input-bordered w-full bg-[#F7F8FA] border-gray-200 text-gray-800 rounded-xl focus:border-[#2A7A5D] focus:outline-none" />
                </div>
                {usernameState.error ? <p className="text-xs text-red-500">{usernameState.error}</p> : null}
                {usernameState.success ? <p className="text-xs text-[#2A7A5D]">{usernameState.success}</p> : null}
                <button type="submit" disabled={usernamePending} className="btn btn-sm bg-[#2A7A5D] hover:bg-[#23664E] text-white border-none rounded-full px-5">
                  {usernamePending ? "Saving..." : "Save Changes"}
                </button>
              </form>

              <form action={passwordAction} className="space-y-3">
                <div className="form-control">
                  <label className="label py-1" htmlFor="currentPassword"><span className="label-text text-gray-600">Current password</span></label>
                  <input id="currentPassword" name="currentPassword" type="password" required className="input input-bordered w-full bg-[#F7F8FA] border-gray-200 text-gray-800 rounded-xl focus:border-[#2A7A5D] focus:outline-none" />
                </div>
                <div className="form-control">
                  <label className="label py-1" htmlFor="newPassword"><span className="label-text text-gray-600">New password</span></label>
                  <input id="newPassword" name="newPassword" type="password" minLength={8} required className="input input-bordered w-full bg-[#F7F8FA] border-gray-200 text-gray-800 rounded-xl focus:border-[#2A7A5D] focus:outline-none" />
                </div>
                <div className="form-control">
                  <label className="label py-1" htmlFor="confirmPassword"><span className="label-text text-gray-600">Confirm password</span></label>
                  <input id="confirmPassword" name="confirmPassword" type="password" minLength={8} required className="input input-bordered w-full bg-[#F7F8FA] border-gray-200 text-gray-800 rounded-xl focus:border-[#2A7A5D] focus:outline-none" />
                </div>
                {passwordState.error ? <p className="text-xs text-red-500">{passwordState.error}</p> : null}
                {passwordState.success ? <p className="text-xs text-[#2A7A5D]">{passwordState.success}</p> : null}
                <button type="submit" disabled={passwordPending} className="btn btn-sm btn-outline rounded-full px-5">
                  {passwordPending ? "Saving..." : "Update password"}
                </button>
              </form>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 flex flex-col gap-5">
          <div className="bg-white rounded-[24px] p-6 border border-gray-100 shadow-sm">
            <h2 className="text-base font-semibold text-gray-800 mb-2">Public Profile</h2>
            <p className="text-xs text-gray-400 mb-4">Let others view your listening stats at a shareable URL.</p>
            <form action={async (fd) => { await updatePublicProfileAction(fd); toast.success(isPublic ? "Profile is now public" : "Profile is now private"); }} className="space-y-3">
              <label className="flex items-center justify-between gap-4 cursor-pointer">
                <div>
                  <p className="text-sm font-medium text-gray-700">Make profile public</p>
                  <p className="text-xs text-gray-400">Anyone with your link can see your stats.</p>
                </div>
                <input type="checkbox" name="isPublicToggle" className="toggle toggle-success" checked={isPublic} onChange={(e) => setIsPublic(e.target.checked)} />
              </label>
              <input type="hidden" name="isPublic" value={String(isPublic)} />
              <div className="flex flex-wrap gap-2">
                <button type="submit" className="btn btn-sm bg-[#2A7A5D] hover:bg-[#23664E] text-white border-none rounded-full px-4">Save</button>
                <button
                  type="button"
                  onClick={async () => {
                    const url = `${window.location.origin}/u/${username}`;
                    try { await navigator.clipboard.writeText(url); } catch { const el = document.createElement("textarea"); el.value = url; el.style.position="fixed"; el.style.opacity="0"; document.body.appendChild(el); el.select(); document.execCommand("copy"); document.body.removeChild(el); }
                    toast.success("Profile link copied");
                  }}
                  className="btn btn-sm btn-outline rounded-full px-4"
                >
                  <Copy weight="Filled" className="w-4 h-4" /> Copy profile link
                </button>
                <a href={`/u/${username}`} target="_blank" rel="noreferrer" className="btn btn-sm bg-[#F7F8FA] text-gray-700 border border-gray-200 hover:bg-gray-100 rounded-full px-4">View profile</a>
              </div>
            </form>
          </div>

          <div className="bg-white rounded-[24px] p-6 border border-gray-100 shadow-sm">
            <h2 className="text-base font-semibold text-gray-800 mb-4">Scrobbling Preferences</h2>
            <div className="space-y-4">
              <label className="flex items-center justify-between gap-4 cursor-pointer">
                <div>
                  <p className="text-sm font-medium text-gray-700">Auto-sync Spotify playback</p>
                  <p className="text-xs text-gray-400">Poll Spotify automatically in the background.</p>
                </div>
                <input type="checkbox" className="toggle toggle-success" checked={autoSync} onChange={(e) => setAutoSync(e.target.checked)} />
              </label>
              <label className="flex items-center justify-between gap-4 cursor-pointer">
                <div>
                  <p className="text-sm font-medium text-gray-700">Ignore tracks under 30 seconds</p>
                  <p className="text-xs text-gray-400">Skip short tracks when scrobbling.</p>
                </div>
                <input type="checkbox" className="toggle toggle-success" checked={ignoreShort} onChange={(e) => setIgnoreShort(e.target.checked)} />
              </label>
            </div>
          </div>

          <div className="bg-white rounded-[24px] p-6 border border-gray-100 shadow-sm flex-1">
            <h2 className="text-base font-semibold text-gray-800 mb-4">Account</h2>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between gap-4"><span className="text-gray-400">Account Created</span><span className="text-gray-700">{new Date(createdAt).toLocaleDateString()}</span></div>
              <div className="flex justify-between gap-4"><span className="text-gray-400">Username</span><span className="text-gray-700">{username}</span></div>
            </div>
            <div className="divider my-4"></div>
            <div className="space-y-3">
              <form action={logoutAction}>
                <button type="submit" className="btn btn-sm btn-outline rounded-full w-full">Log out</button>
              </form>
              <form action={deleteAction} className="space-y-2">
                <p className="text-xs text-gray-400">Type your username to permanently delete your account.</p>
                <input id="confirmation" name="confirmation" placeholder={username} required className="input input-bordered input-sm w-full bg-[#F7F8FA] border-gray-200 rounded-xl focus:border-red-400 focus:outline-none" />
                {deleteState.error ? <p className="text-xs text-red-500">{deleteState.error}</p> : null}
                <button type="submit" disabled={deletePending} className="btn btn-sm btn-error text-white rounded-full w-full">
                  {deletePending ? "Deleting..." : "Delete Account"}
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
