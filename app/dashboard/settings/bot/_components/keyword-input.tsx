"use client";

import { useState, KeyboardEvent } from "react";
import * as Icons from "lucide-react";

export default function KeywordInput() {
  const [keywords, setKeywords] = useState<string[]>([]);
  const [inputValue, setInputValue] = useState("");

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "," || e.key === "Enter") {
      e.preventDefault();
      addKeyword(inputValue);
    }
  };

  const handleBlur = () => {
    addKeyword(inputValue);
  };

  const addKeyword = (value: string) => {
    const trimmed = value.trim().replace(/,/g, "");
    if (trimmed && !keywords.includes(trimmed)) {
      setKeywords([...keywords, trimmed]);
    }
    setInputValue("");
  };

  const removeKeyword = (indexToRemove: number) => {
    setKeywords(keywords.filter((_, index) => index !== indexToRemove));
  };

  return (
    <div className="flex flex-col gap-1 w-full">
      <label htmlFor="keyword-input" className="text-xs font-medium text-gray-500">
        Se o cliente enviar a palavra-chave (pressione vírgula ou enter para adicionar):
      </label>
      
      {/* Hidden input to hold the actual value for the form submission */}
      <input type="hidden" name="keyword" value={keywords.join(",")} />

      <div className="flex flex-wrap gap-2 items-center w-full rounded border border-gray-300 px-3 py-2 text-sm bg-white focus-within:border-gray-500">
        {keywords.map((kw, index) => (
          <span key={index} className="flex items-center gap-1 bg-indigo-100 text-indigo-800 px-2 py-1 rounded text-xs font-medium">
            {kw}
            <button
              type="button"
              onClick={() => removeKeyword(index)}
              className="hover:bg-indigo-200 rounded-full p-0.5 transition-colors"
            >
              <Icons.X className="w-3 h-3" />
            </button>
          </span>
        ))}
        <input
          type="text"
          id="keyword-input"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={handleKeyDown}
          onBlur={handleBlur}
          placeholder={keywords.length === 0 ? "Ex: oi, olá, preç*" : ""}
          className="flex-1 outline-none bg-transparent min-w-[120px]"
        />
      </div>
    </div>
  );
}
