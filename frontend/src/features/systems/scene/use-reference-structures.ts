import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import type { ReferenceStructure } from "./scene-descriptor";

/**
 * Manages user-attached reference mechanical structures (`.glb` / `.gltf` chassis meshes)
 * and global mechanical-body ghost opacity for the 3D tab, revoking blob URLs cleanly on removal/unmount.
 */
export function useReferenceStructures() {
  const [structures, setStructures] = useState<ReferenceStructure[]>([]);
  const [mechanicalOpacity, setMechanicalOpacity] = useState(1);
  const [open, setOpen] = useState(false);
  const urlsRef = useRef<Map<string, string>>(new Map());

  const attachFile = useCallback((file: File) => {
    const url = URL.createObjectURL(file);
    const id = `s${Date.now().toString(36)}`;
    urlsRef.current.set(id, url);
    const next: ReferenceStructure = {
      id,
      name: file.name,
      url,
      opacity: 0.35,
      visible: true,
      scaleToMm: 1000,
      offsetMm: [0, 0, 0],
    };
    setStructures((prev) => [...prev, next]);
    toast.success(`Loaded reference structure ${file.name} (35% ghost)`);
  }, []);

  const updateStructure = useCallback((id: string, patch: Partial<ReferenceStructure>) => {
    setStructures((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  }, []);

  const removeStructure = useCallback((id: string) => {
    const url = urlsRef.current.get(id);
    if (url) {
      URL.revokeObjectURL(url);
      urlsRef.current.delete(id);
    }
    setStructures((prev) => prev.filter((s) => s.id !== id));
  }, []);

  useEffect(() => {
    const urls = urlsRef.current;
    return () => {
      for (const u of urls.values()) URL.revokeObjectURL(u);
      urls.clear();
    };
  }, []);

  return {
    structures,
    mechanicalOpacity,
    setMechanicalOpacity,
    open,
    setOpen,
    attachFile,
    updateStructure,
    removeStructure,
  };
}
