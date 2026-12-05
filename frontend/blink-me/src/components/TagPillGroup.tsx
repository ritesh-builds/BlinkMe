'use client';

import React, { useState } from 'react';
import { SparklesIcon, CloseIcon, PlusIcon } from './Icons';

interface TagPillGroupProps {
  tags: string[];
  onChange: (tags: string[]) => void;
  isLoadingAI?: boolean;
  onGenerateAI?: () => void;
  aiSuggestedCount?: number;
}

export function TagPillGroup({
  tags,
  onChange,
  isLoadingAI = false,
  onGenerateAI,
  aiSuggestedCount = 0
}: TagPillGroupProps) {
  const [newTagInput, setNewTagInput] = useState('');

  const handleAddTag = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const clean = newTagInput.trim().toLowerCase();
    if (clean && !tags.includes(clean)) {
      onChange([...tags, clean]);
      setNewTagInput('');
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    onChange(tags.filter(t => t !== tagToRemove));
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <label className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
          <span>Search & Discovery Tags ({tags.length})</span>
          {aiSuggestedCount > 0 && (
            <span className="text-[10px] font-black bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full">
              {aiSuggestedCount} AI Indic Tags
            </span>
          )}
        </label>

        {onGenerateAI && (
          <button
            type="button"
            onClick={onGenerateAI}
            disabled={isLoadingAI}
            className="flex items-center gap-1.5 text-xs font-extrabold text-emerald-700 hover:text-emerald-800 bg-emerald-50 hover:bg-emerald-100/80 px-3 py-1.5 rounded-xl border border-emerald-200 transition disabled:opacity-50"
          >
            <SparklesIcon className="w-3.5 h-3.5 text-emerald-700" />
            <span>{isLoadingAI ? 'Generating Indic Tags...' : '✨ Auto-Generate with AI'}</span>
          </button>
        )}
      </div>

      {/* Tags Chips Display */}
      <div className="flex flex-wrap gap-1.5 min-h-12 p-3 rounded-2xl bg-slate-50 border border-slate-200">
        {tags.length === 0 ? (
          <span className="text-xs text-slate-400 italic">
            No tags yet. Click &quot;Auto-Generate with AI&quot; or type below to add multilingual tags.
          </span>
        ) : (
          tags.map((tag, idx) => (
            <span
              key={idx}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-bold bg-white text-slate-800 border border-slate-200 shadow-2xs hover:border-slate-300 transition"
            >
              <span>{tag}</span>
              <button
                type="button"
                onClick={() => handleRemoveTag(tag)}
                className="text-slate-400 hover:text-rose-600 rounded-full transition"
                title={`Remove ${tag}`}
              >
                <CloseIcon className="w-3 h-3" />
              </button>
            </span>
          ))
        )}
      </div>

      {/* Manual Tag Add Form */}
      <div className="flex gap-2">
        <input
          type="text"
          value={newTagInput}
          onChange={e => setNewTagInput(e.target.value)}
          onKeyDown={e => {
            if (e.key === 'Enter') {
              e.preventDefault();
              handleAddTag();
            }
          }}
          placeholder="Add custom tag (e.g. doodh, बटाटा, fresh)..."
          className="flex-1 px-3.5 py-2 text-xs font-semibold rounded-xl bg-white border border-slate-200 focus:outline-hidden focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/10 placeholder:text-slate-400 placeholder:font-normal"
        />
        <button
          type="button"
          onClick={() => handleAddTag()}
          className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white font-bold text-xs rounded-xl flex items-center gap-1 transition"
        >
          <PlusIcon className="w-3.5 h-3.5 text-white" />
          <span>Add Tag</span>
        </button>
      </div>
    </div>
  );
}

