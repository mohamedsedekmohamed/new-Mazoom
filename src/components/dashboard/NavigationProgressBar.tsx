"use client";

import React from "react";
import { useIsFetching } from "@tanstack/react-query";

export const NavigationProgressBar: React.FC = () => {
  const isFetching = useIsFetching();
  const active = isFetching > 0;

  return (
    <div className="absolute bottom-0 left-0 right-0 h-[2.5px] overflow-hidden bg-transparent pointer-events-none">
      <div
        className={`h-full bg-primary transition-all duration-300 ${
          active ? "w-4/5 opacity-100 animate-pulse" : "w-0 opacity-0"
        }`}
      />
    </div>
  );
};
