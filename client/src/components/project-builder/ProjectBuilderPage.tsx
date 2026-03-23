import { useEffect, useCallback } from 'react';
import { profileService, type InteriorRenderTemplate, type RenderTemplateFields } from '../../services/profileService';
import { jobService } from '../../services/jobService';
import { useProfile } from '../../hooks/useProfiles';
import { useProjectBuilder } from './hooks/useProjectBuilder';
import { useAutoSave } from './hooks/useAutoSave';
import { BuilderLayout } from './layout/BuilderLayout';
import { FormPanel } from './layout/FormPanel';
import { OutputPanel } from './layout/OutputPanel';
import { SectionWrapper } from './shared/SectionWrapper';
import { ProjectOverviewSection } from './sections/ProjectOverviewSection';
import { LayoutUploadSection } from './sections/LayoutUploadSection';
import { LightingPresetSection } from './sections/LightingPresetSection';
import { MaterialAssignmentSection } from './sections/MaterialAssignmentSection';
import { RenderControlsSection } from './sections/RenderControlsSection';
import { LinkedStyleProfileSection } from './sections/LinkedStyleProfileSection';

interface ProjectBuilderPageProps {
  profileId: string | undefined;
  onNewProfileCreated: (id: string) => void;
  onBack: () => void;
}

export function ProjectBuilderPage({
  profileId,
  onNewProfileCreated,
  onBack,
}: ProjectBuilderPageProps) {
  const [state, dispatch] = useProjectBuilder();
  const { profile, loading, error: loadError } = useProfile(profileId);

  // Load profile into state
  useEffect(() => {
    if (!profile) return;
    const p = profile as InteriorRenderTemplate;
    dispatch({
      type: 'LOAD_PROFILE',
      payload: {
        name: p.name,
        clientName: p.description ?? '',
        fields: p.fields ?? {},
        wireframeUrl: p.wireframeUrl ?? null,
        depthMapUrl: p.depthMapUrl ?? null,
        styleProfileId: p.styleProfileId ?? null,
      },
    });
  }, [profile, dispatch]);

  const handleSave = useCallback(async () => {
    dispatch({ type: 'SET_SAVING', payload: true });
    dispatch({ type: 'SET_SAVE_ERROR', payload: null });
    try {
      const payload = {
        name: state.name,
        description: state.clientName || undefined,
        fields: state.fields as RenderTemplateFields,
        wireframeUrl: state.wireframeUrl ?? undefined,
        depthMapUrl: state.depthMapUrl ?? undefined,
      };
      if (profileId) {
        await profileService.update(profileId, payload);
      } else {
        const created = await profileService.create(payload);
        onNewProfileCreated(created.id);
      }
      dispatch({ type: 'SET_DIRTY', payload: false });
    } catch (e) {
      dispatch({ type: 'SET_SAVE_ERROR', payload: e instanceof Error ? e.message : 'Save failed' });
    } finally {
      dispatch({ type: 'SET_SAVING', payload: false });
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profileId, state.name, state.clientName, state.fields, state.wireframeUrl, state.depthMapUrl]);

  // Load most recent completed render when opening an existing project
  useEffect(() => {
    if (!profileId) return;
    jobService.listByProfile(profileId).then((jobs) => {
      const last = jobs.find((j) => j.status === 'completed' && j.imageUrl);
      if (last) {
        dispatch({
          type: 'SET_GENERATE_RESULT',
          payload: {
            jobId:           last.id,
            status:          last.status,
            imageUrl:        last.imageUrl,
            compiledPrompt:  last.compiledPrompt,
            assembledPrompt: null,
            aiEnhanced:      false,
            seed:            null,
            warnings:        [],
            durationMs:      last.durationMs,
            imagenDurationMs: null,
          },
        });
      }
    }).catch(() => { /* non-critical — silently ignore */ });
  // Only run once when the profileId is first known
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profileId]);

  const { lastSaved } = useAutoSave(profileId, state, handleSave);

  const canGenerate = !!(
    state.wireframeUrl &&
    state.fields.lightingPreset &&
    profileId
  );

  const handleFieldChange = (updates: Partial<RenderTemplateFields>) => {
    dispatch({ type: 'SET_FIELDS', payload: updates });
  };

  const handleDuplicate = async () => {
    if (!profileId) return;
    try {
      const created = await profileService.create({
        name: `${state.name} (copy)`,
        description: state.clientName || undefined,
        fields: state.fields as RenderTemplateFields,
        wireframeUrl: state.wireframeUrl ?? undefined,
        depthMapUrl: state.depthMapUrl ?? undefined,
      });
      onNewProfileCreated(created.id);
    } catch {
      // non-critical
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="spinner" />
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="flex items-center justify-center h-full">
        <p className="text-red-400 text-sm">{loadError}</p>
      </div>
    );
  }

  const formContent = (
    <>
      {/* 1. Project Overview — no wrapper, always at top */}
      <ProjectOverviewSection
        name={state.name}
        clientName={state.clientName}
        onNameChange={(v) => dispatch({ type: 'SET_NAME', payload: v })}
        onClientNameChange={(v) => dispatch({ type: 'SET_CLIENT_NAME', payload: v })}
      />

      {/* 2. Layout Upload — required */}
      <SectionWrapper
        label="Wireframe Upload"
        badge="required"
        collapsible={false}
        defaultOpen
        summary={state.wireframeUrl ? 'Wireframe attached' : undefined}
      >
        <LayoutUploadSection
          wireframeUrl={state.wireframeUrl}
          depthMapUrl={state.depthMapUrl}
          onWireframeChange={(url) => dispatch({ type: 'SET_WIREFRAME_URL', payload: url })}
          onDepthMapChange={(url) => dispatch({ type: 'SET_DEPTH_MAP_URL', payload: url })}
        />
      </SectionWrapper>

      {/* 2.5 Style Profile — link a reusable visual style profile */}
      <SectionWrapper
        label="Style Profile"
        collapsible
        defaultOpen={!!state.styleProfileId}
        badge={state.styleProfileId ? 'linked' : undefined}
      >
        <LinkedStyleProfileSection
          projectId={profileId}
          linkedProfileId={state.styleProfileId}
          onLinkedProfileChange={(id) =>
            dispatch({ type: 'SET_STYLE_PROFILE_ID', payload: id })
          }
        />
      </SectionWrapper>

      {/* 3. Lighting */}
      <SectionWrapper label="Lighting Preset" badge="required">
        <LightingPresetSection fields={state.fields} onChange={handleFieldChange} />
      </SectionWrapper>

      {/* 5. Materials */}
      <SectionWrapper
        label="Material Assignment"
        collapsible
        defaultOpen
        summary={
          [state.fields.floorMaterial, state.fields.wallMaterial, state.fields.ceilingMaterial]
            .filter(Boolean)
            .map((m) => m!.replace(/_/g, ' '))
            .join(', ') || undefined
        }
      >
        <MaterialAssignmentSection
          fields={state.fields}
          activeSurface={state.activeSurface}
          onActiveSurfaceChange={(key) => dispatch({ type: 'SET_ACTIVE_SURFACE', payload: key })}
          onChange={handleFieldChange}
        />
      </SectionWrapper>

      {/* 7. Render Controls */}
      <SectionWrapper label="Render Controls" collapsible defaultOpen={false}>
        <RenderControlsSection fields={state.fields} onChange={handleFieldChange} />
      </SectionWrapper>
    </>
  );

  return (
    <BuilderLayout
      form={
        <FormPanel
          onBack={onBack}
          saving={state.saving}
          saveError={state.saveError}
          lastSaved={lastSaved}
          onSave={handleSave}
        >
          {formContent}
        </FormPanel>
      }
      output={
        <OutputPanel
          profileId={profileId}
          canGenerate={canGenerate}
          previewing={state.previewing}
          previewResult={state.previewResult}
          previewError={state.previewError}
          previewStep={state.generateStep}
          generating={state.generating}
          generateStep={state.generateStep}
          generateResult={state.generateResult}
          generateError={state.generateError}
          lockedSeed={state.fields.seed}
          onPreviewStart={() => {
            dispatch({ type: 'SET_PREVIEWING', payload: true });
          }}
          onPreviewStep={(step) => dispatch({ type: 'SET_GENERATE_STEP', payload: step })}
          onPreviewResult={(result) => dispatch({ type: 'SET_PREVIEW_RESULT', payload: result })}
          onPreviewError={(msg) => dispatch({ type: 'SET_PREVIEW_ERROR', payload: msg })}
          onClearPreview={() => dispatch({ type: 'CLEAR_PREVIEW' })}
          onGenerateStart={() => {
            dispatch({ type: 'SET_GENERATING', payload: true });
          }}
          onGenerateStep={(step) => dispatch({ type: 'SET_GENERATE_STEP', payload: step })}
          onGenerateResult={(result) => dispatch({ type: 'SET_GENERATE_RESULT', payload: result })}
          onGenerateError={(msg) => dispatch({ type: 'SET_GENERATE_ERROR', payload: msg })}
          onDuplicate={handleDuplicate}
        />
      }
    />
  );
}
