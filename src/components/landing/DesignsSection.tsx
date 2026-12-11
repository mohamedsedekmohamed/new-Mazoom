"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { LandingDesign } from "@/types";

interface DesignsSectionProps {
  designs: LandingDesign[];
}

export const DesignsSection: React.FC<DesignsSectionProps> = ({ designs }) => {
  const [selectedImg, setSelectedImg] = useState<LandingDesign | null>(null);

  useEffect(() => {
    if (!selectedImg) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedImg(null);
    };
    window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, [selectedImg]);

  return (
    <section className="py-12 bg-gray-50" dir="rtl" id="designs">
      <div className="container mx-auto px-4">
        <div className="text-center mb-10">
          <h2 className="text-3xl font-bold text-gray-800 mb-2">أعمالنا</h2>
          <div className="w-20 h-1 bg-[#52716b] mx-auto rounded-full" />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {designs.map((item) => (
            <motion.div
              key={item.id}
              onClick={() => setSelectedImg(item)}
              className="group relative overflow-hidden rounded-xl bg-white shadow-md hover:shadow-xl transition-shadow duration-300 cursor-pointer"
            >
              <div className="aspect-[2/3] overflow-hidden bg-gray-200">
                <img
                  src={item.file}
                  alt={item.en_name || item.ar_name}
                  className="w-full h-full object-cover transform group-hover:scale-110 transition-transform duration-500"
                />
              </div>

              <div className="p-4 bg-white">
                <h3 className="text-base font-semibold text-gray-700 text-center">
                  {item.ar_name}
                </h3>
              </div>

              <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center">
                <span className="bg-white/90 px-4 py-2 rounded-full text-[#52716b] font-bold text-sm">
                  تكبير 🔍
                </span>
              </div>
            </motion.div>
          ))}
        </div>
      </div>

      <AnimatePresence>
        {selectedImg && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedImg(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.85, y: 30 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.85, y: 30 }}
              className="relative max-w-4xl w-full max-h-[90vh] flex flex-col items-center"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                className="absolute -top-10 right-0 text-white text-3xl font-bold hover:text-gray-300 cursor-pointer"
                onClick={() => setSelectedImg(null)}
                aria-label="Close preview"
              >
                ✕
              </button>
              <img
                src={selectedImg.file}
                alt={selectedImg.en_name || selectedImg.ar_name}
                className="max-w-full max-h-[80vh] rounded-lg shadow-2xl object-contain"
              />
              <h3 className="mt-4 text-white text-xl font-bold">{selectedImg.ar_name}</h3>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
};
