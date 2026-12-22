"use client";

import { useEffect } from "react";
import { initBrowserOtel } from "./browser";

export const OtelBootstrap = () => {
  useEffect(() => {
    initBrowserOtel();
  }, []);
  return null;
};
