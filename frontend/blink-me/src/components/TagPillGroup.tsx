'use client';

import React, { useState } from 'react';
import { SparklesIcon, CloseIcon, PlusIcon } from './Icons';

export interface EditableTag {
  value: string;
  source: 'rule' | 'ai' | 'manual';
}

interface TagPillGroupProps {
  tags: EditableTag[];
  onChange: (tags: EditableTag[]) => void;
  isLoadingAI?: boolean;
  onGenerateAI?: () => void;
  aiError?: string | null;
}

export function TagPillGroup({
  tags,
  onChange,
  isLoadingAI = false,
  onGenerateAI,
  aiError
}: TagPillGroupProps) {
  const [newTagInput, setNewTagInput] = useState('');

  const handleAddTag = () => {
    const clean = newTagInput.trim().toLowerCase();
    if (clean && !tags.some(t => t.value === clean)) {
      onChange([...tags, { value: clean, source: 'manual' }]);
      setNewTagInput('');
    }
  };

  const handleRemoveTag = (tagValue: string) => {
    onChange(tags.filter(t => t.value !== tagValue));
  };

  const aiCount = tags.filter(t => t.source === 'ai').length;
  const savedOrRuleCount = tags.length - aiCount;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
            Search &amp; Discovery Tags ({tags.length})
          </span>
          {savedOrRuleCount > 0 && (
            <span className="text-[10px] font-bold bg-slate-100 text-slate-700 px-2 py-0.5 rounded-full">
              {savedOrRuleCount} rule/manual
            </span>
          )}
          {aiCount > 0 && (
            <span className="text-[10px] font-bold bg-amber-100 text-amber-900 px-2 py-0.5 rounded-full">
              {aiCount} AI suggested
            </span>
          )}
        </div>

        {onGenerateAI && (
          <button
            type="button"
            onClick={onGenerateAI}
            disabled={isLoadingAI}
            className="flex items-center gap-1.5 text-xs font-extrabold text-emerald-700 hover:text-emerald-800 bg-emerald-50 hover:bg-emerald-100 px-3 py-1.5 rounded-xl border border-emerald-200 transition disabled:opacity-50 cursor-pointer"
          >
            <SparklesIcon className="w-3.5 h-3.5 text-emerald-700" />
            <span>{isLoadingAI ? 'Generating Indic Tags...' : 'Generate AI Tags'}</span>
          </button>
        )}
      </div>

      {aiError && (
        <div role="alert" className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-xs font-medium text-amber-900">
          {aiError}
        </div>
      )}

      {/* Tag Chips */}
      <div className="flex flex-wrap gap-1.5 min-h-14 p-3 rounded-2xl bg-slate-50 border border-slate-200">
        {tags.length === 0 ? (
          <span className="text-xs text-slate-400">
            Type a product title for instant rule tags, click &ldquo;Generate AI Tags&rdquo;, or add custom tags below.
          </span>
        ) : (
          tags.map(tag => {
            const isAI = tag.source === 'ai';
            return (
              <span
                key={tag.value}
                className={`blink-pop inline-flex items-center gap-1.5 pl-2.5 pr-2 py-1 rounded-xl text-xs font-bold border transition-colors duration-150 ${
                  isAI
                    ? 'bg-amber-50 text-amber-950 border-amber-200'
                    : 'bg-white text-slate-800 border-slate-200'
                }`}
              >
                <span
                  className={`text-[9px] uppercase font-black px-1 py-0.2 rounded ${
                    isAI
                      ? 'bg-amber-200/80 text-amber-900'
                      : tag.source === 'rule'
                      ? 'bg-slate-100 text-slate-600'
                      : 'bg-emerald-100 text-emerald-800'
                  }`}
                >
                  {tag.source}
                </span>
                <span>{tag.value}</span>
                <button
                  type="button"
                  onClick={() => handleRemoveTag(tag.value)}
                  className="text-slate-400 hover:text-rose-600 rounded-full transition cursor-pointer"
                  aria-label={`Remove tag ${tag.value}`}
                >
                  <CloseIcon className="w-3 h-3" />
                </button>
              </span>
            );
          })
        )}
      </div>

      {/* Manual Tag Add */}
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
          placeholder="Add tag manually (e.g. doodh, दूध, toned milk)..."
          aria-label="Add custom search tag"
          className="flex-1 px-3.5 py-2 text-xs font-semibold rounded-xl bg-white border border-slate-200 focus:outline-hidden focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15 placeholder:text-slate-400 placeholder:font-normal"
        />
        <button
          type="button"
          onClick={handleAddTag}
          className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white font-bold text-xs rounded-xl flex items-center gap-1 transition cursor-pointer"
        >
          <PlusIcon className="w-3.5 h-3.5 text-white" />
          <span>Add</span>
        </button>
      </div>

      <p className="text-[11px] text-slate-500">
        All non-KB tags pass through the server-side Tag Safety Gate before indexing. Review and remove any unwanted AI suggestions before submitting.
      </p>
    </div>
  );
}
