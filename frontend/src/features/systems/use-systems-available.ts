import { useEffect, useState } from "react";

import { fetchAuthConfig } from "@/lib/auth";

let availability: Promise<boolean> | null = null;

/** Whether the backend serves System Builder (PRISM_SYSTEMS_ENABLED); its routes 404 otherwise. */
export function systemsAvailable(): Promise<boolean> {
  availability ??= fetchAuthConfig().then(
    (config) => config.systems_enabled === true,
    () => {
      availability = null;
      return false;
    },
  );
  return availability;
}

/** Whether System Builder is served; false until the app configuration says so. */
export function useSystemsAvailable(): boolean {
  const [available, setAvailable] = useState(false);
  useEffect(() => {
    let cancelled = false;
    void systemsAvailable().then((value) => { if (!cancelled) setAvailable(value); });
    return () => { cancelled = true; };
  }, []);
  return available;
}
