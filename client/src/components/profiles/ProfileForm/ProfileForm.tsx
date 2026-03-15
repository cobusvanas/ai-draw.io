import { useState } from 'react';
import type { RenderTemplateFields } from '../../../services/profileService';
import { SectionBlock } from './SectionBlock';
import { SpaceSection } from './SpaceSection';
import { MaterialsSection } from './MaterialsSection';
import { LightingSection } from './LightingSection';
import { CameraSection } from './CameraSection';
import { DesignStyleSection } from './DesignStyleSection';
import { RenderControlsSection } from './RenderControlsSection';
import { NegativeSection } from './NegativeSection';

type SectionId =
  | 'space'
  | 'designStyle'
  | 'materials'
  | 'lighting'
  | 'camera'
  | 'renderControls'
  | 'negativePrompt';

interface SectionDef {
  id: SectionId;
  label: string;
  component: React.ComponentType<{
    fields: Partial<RenderTemplateFields>;
    onChange: (u: Partial<RenderTemplateFields>) => void;
  }>;
  defaultOpen?: boolean;
  required?: boolean;
}

const ALL_SECTIONS: SectionDef[] = [
  { id: 'space',          label: 'Space Configuration',  component: SpaceSection,         defaultOpen: true,  required: true },
  { id: 'designStyle',    label: 'Design Style',         component: DesignStyleSection,   defaultOpen: true,  required: true },
  { id: 'lighting',       label: 'Lighting Design',      component: LightingSection,      defaultOpen: true,  required: true },
  { id: 'camera',         label: 'Camera Preset',        component: CameraSection,        defaultOpen: true,  required: true },
  { id: 'materials',      label: 'Material Mapping',     component: MaterialsSection },
  { id: 'renderControls', label: 'Render Controls',      component: RenderControlsSection },
  { id: 'negativePrompt', label: 'Negative Prompt',      component: NegativeSection },
];

interface Props {
  fields: Partial<RenderTemplateFields>;
  onChange: (updates: Partial<RenderTemplateFields>) => void;
}

export function ProfileForm({ fields, onChange }: Props) {
  const [openSections, setOpenSections] = useState<Set<SectionId>>(
    () => new Set(ALL_SECTIONS.filter((s) => s.defaultOpen).map((s) => s.id)),
  );

  const [activeSections, setActiveSections] = useState<SectionId[]>(
    () => ALL_SECTIONS.map((s) => s.id),
  );

  const toggleOpen = (id: SectionId) => {
    setOpenSections((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const removeSection = (id: SectionId) => {
    const def = ALL_SECTIONS.find((s) => s.id === id);
    if (def?.required) return; // required sections cannot be removed
    setActiveSections((prev) => prev.filter((s) => s !== id));
    setOpenSections((prev) => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
  };

  const addSection = (id: SectionId) => {
    setActiveSections((prev) => {
      const order = ALL_SECTIONS.map((s) => s.id);
      const next = [...prev, id];
      next.sort((a, b) => order.indexOf(a) - order.indexOf(b));
      return next;
    });
    setOpenSections((prev) => new Set([...prev, id]));
  };

  const inactiveSections = ALL_SECTIONS.filter(
    (s) => !s.required && !activeSections.includes(s.id),
  );

  return (
    <div className="space-y-2">
      {activeSections.map((id) => {
        const def = ALL_SECTIONS.find((s) => s.id === id)!;
        const SectionComponent = def.component;
        return (
          <SectionBlock
            key={id}
            id={id}
            label={def.label}
            isOpen={openSections.has(id)}
            onToggle={() => toggleOpen(id)}
            onRemove={() => removeSection(id)}
          >
            <SectionComponent fields={fields} onChange={onChange} />
          </SectionBlock>
        );
      })}

      {inactiveSections.length > 0 && (
        <div className="pt-2">
          <p className="text-xs text-gray-600 mb-2 flex items-center gap-1.5">
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
            </svg>
            Add section
          </p>
          <div className="flex flex-wrap gap-2">
            {inactiveSections.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => addSection(s.id)}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-gray-400 border border-dashed border-gray-700 rounded-lg hover:border-indigo-500 hover:text-indigo-300 transition-all"
              >
                <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                </svg>
                {s.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
