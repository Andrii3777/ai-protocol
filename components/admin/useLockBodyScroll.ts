"use client";

import { useEffect } from "react";

export function useLockBodyScroll(locked: boolean) {
  useEffect(() => {
    if (!locked) {
      return;
    }

    const { body, documentElement } = document;
    const currentLocks = Number(body.dataset.scrollLockCount ?? "0");

    body.dataset.scrollLockCount = String(currentLocks + 1);

    if (currentLocks === 0) {
      body.dataset.previousBodyOverflow = body.style.overflow;
      body.dataset.previousHtmlOverflow = documentElement.style.overflow;
      body.style.overflow = "hidden";
      documentElement.style.overflow = "hidden";
    }

    return () => {
      const activeLocks = Number(body.dataset.scrollLockCount ?? "1");
      const nextLocks = Math.max(0, activeLocks - 1);

      if (nextLocks === 0) {
        body.style.overflow = body.dataset.previousBodyOverflow ?? "";
        documentElement.style.overflow = body.dataset.previousHtmlOverflow ?? "";
        delete body.dataset.scrollLockCount;
        delete body.dataset.previousBodyOverflow;
        delete body.dataset.previousHtmlOverflow;
        return;
      }

      body.dataset.scrollLockCount = String(nextLocks);
    };
  }, [locked]);
}
