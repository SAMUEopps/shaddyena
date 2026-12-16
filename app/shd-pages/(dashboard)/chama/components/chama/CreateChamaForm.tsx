// "use client";

// import { useState } from "react";
// import { useRouter } from "next/navigation";

// export function CreateChamaForm() {
//   const router = useRouter();
//   const [loading, setLoading] = useState(false);
//   const [error, setError] = useState<string | null>(null);

//   async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
//     e.preventDefault();
//     setError(null);
//     setLoading(true);

//     const formData = new FormData(e.currentTarget);
//     const payload = {
//       name: formData.get("name"),
//       description: formData.get("description"),
//     };

//     try {
//       const res = await fetch("/api/shd-api/api/finance/groups", {
//         method: "POST",
//         headers: { "Content-Type": "application/json" },
//         body: JSON.stringify(payload),
//       });
//       const data = await res.json();
//       if (!res.ok) throw new Error(data.error ?? "Failed");
//       router.push(`/chama/${data.group._id}`);
//     } catch (err) {
//       setError(err instanceof Error ? err.message : "Something went wrong");
//     } finally {
//       setLoading(false);
//     }
//   }

//   return (
//     <form
//       onSubmit={onSubmit}
//       className="space-y-4 rounded-2xl bg-white p-6 shadow-sm"
//     >
//       <div>
//         <label className="block text-sm font-medium text-secondary">
//           Chama name
//         </label>
//         <input
//           name="name"
//           required
//           className="mt-1 w-full rounded-xl border border-gray-200 px-4 py-2 text-sm focus:border-primary focus:outline-none"
//           placeholder="e.g. Umoja Investment Group"
//         />
//       </div>

//       <div>
//         <label className="block text-sm font-medium text-secondary">
//           Description
//         </label>
//         <textarea
//           name="description"
//           rows={3}
//           className="mt-1 w-full rounded-xl border border-gray-200 px-4 py-2 text-sm focus:border-primary focus:outline-none"
//           placeholder="What is this chama about?"
//         />
//       </div>

//       {error && (
//         <p className="rounded-xl bg-red-50 px-4 py-2 text-sm text-red-600">
//           {error}
//         </p>
//       )}

//       <button
//         type="submit"
//         disabled={loading}
//         className="w-full rounded-xl bg-primary px-4 py-3 font-medium text-white transition hover:bg-accent-dark disabled:opacity-50"
//       >
//         {loading ? "Creating..." : "Create Chama"}
//       </button>
//     </form>
//   );
// }


"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/shd-contexts/AuthContext";

export function CreateChamaForm() {
  const router = useRouter();
  const { token } = useAuth();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    if (!token) {
      setError("Your session has expired. Please log in again.");
      router.replace("/shd-pages/login");
      return;
    }

    setLoading(true);

    const formData = new FormData(e.currentTarget);

    const payload = {
      name: formData.get("name"),
      description: formData.get("description"),
    };

    try {
      const res = await fetch("/api/shd-api/api/finance/groups", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok) {
        if (res.status === 401) {
          throw new Error("Session expired or invalid. Please log in again.");
        }

        throw new Error(data.error ?? "Failed to create Chama");
      }

      router.push(`/chama/${data.group._id}`);

    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong"
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <form
      onSubmit={onSubmit}
      className="space-y-4 rounded-2xl bg-white p-6 shadow-sm"
    >
      <div>
        <label className="block text-sm font-medium text-secondary">
          Chama name
        </label>

        <input
          name="name"
          required
          className="mt-1 w-full rounded-xl border border-gray-200 px-4 py-2 text-sm focus:border-primary focus:outline-none"
          placeholder="e.g. Umoja Investment Group"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-secondary">
          Description
        </label>

        <textarea
          name="description"
          rows={3}
          className="mt-1 w-full rounded-xl border border-gray-200 px-4 py-2 text-sm focus:border-primary focus:outline-none"
          placeholder="What is this chama about?"
        />
      </div>

      {error && (
        <p className="rounded-xl bg-red-50 px-4 py-2 text-sm text-red-600">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={loading}
        className="w-full rounded-xl bg-primary px-4 py-3 font-medium text-white transition hover:bg-accent-dark disabled:opacity-50"
      >
        {loading ? "Creating..." : "Create Chama"}
      </button>
    </form>
  );
}
