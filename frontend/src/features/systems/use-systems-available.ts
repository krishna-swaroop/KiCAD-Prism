import { useEffect, useState } from "react";

import { systemsAvailable } from "./api";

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
