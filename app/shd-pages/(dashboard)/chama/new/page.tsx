// shd-pages/chama/new/page.tsx
"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

import { CreateChamaForm } from "../components/chama/CreateChamaForm";
import { useAuth } from "@/shd-contexts/AuthContext";

export default function NewChamaPage() {
  const router = useRouter();
  const { isLoading, isAuthenticated } = useAuth();

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.replace("/shd-pages/login");
    }
  }, [isLoading, isAuthenticated, router]);

  if (isLoading) {
    return (
      <div className="container max-w-2xl py-8">
        <div className="mb-6 space-y-2">
          <div className="h-4 w-32 animate-pulse rounded bg-gray-100" />
          <div className="h-7 w-56 animate-pulse rounded bg-gray-100" />
          <div className="h-4 w-80 animate-pulse rounded bg-gray-100" />
        </div>
        <div className="h-64 animate-pulse rounded-2xl bg-gray-100" />
      </div>
    );
  }

  if (!isAuthenticated) return null;

  return (
    <div className="container max-w-2xl py-8">
      <div className="mb-6">
        <Link
          href="/shd-pages/chama"
          className="inline-flex items-center gap-1 text-sm text-muted transition hover:text-primary"
        >
          ← Back to chamas
        </Link>
        <h1 className="mt-3 text-2xl font-bold text-secondary">
          Create a new chama
        </h1>
        <p className="mt-1 text-sm text-muted">
          Set up a group for rotational savings. You can enable collective
          investments later.
        </p>
      </div>

      <CreateChamaForm />
    </div>
  );
}