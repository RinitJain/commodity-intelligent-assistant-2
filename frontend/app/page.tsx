import { Dashboard } from "@/components/dashboard";

export default function Page() {
  return <Dashboard initialPortfolio={{ as_of_date: "2026-06-20", positions: [] }} />;
}
