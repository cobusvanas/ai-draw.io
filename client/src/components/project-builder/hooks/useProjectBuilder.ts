import { useReducer } from 'react';
import type {
  RenderTemplateFields,
  GenerateResult,
  CompileResult,
} from '../../../services/profileService';

export type SurfaceKey = 'floor' | 'wall' | 'ceiling' | 'counter' | 'shelving' | 'featureWall';

export interface BuilderState {
  name: string;
  clientName: string;
  fields: Partial<RenderTemplateFields>;
  wireframeUrl: string | null;
  depthMapUrl: string | null;
  styleProfileId: string | null;
  saving: boolean;
  saveError: string | null;
  isDirty: boolean;
  // Phase 1: prompt compilation / preview
  previewing: boolean;
  previewResult: CompileResult | null;
  previewError: string | null;
  // Phase 2: final image generation
  generating: boolean;
  generateStep: string;
  generateResult: GenerateResult | null;
  generateError: string | null;
  activeSurface: SurfaceKey | null;
}

export type BuilderAction =
  | { type: 'LOAD_PROFILE'; payload: { name: string; clientName: string; fields: Partial<RenderTemplateFields>; wireframeUrl: string | null; depthMapUrl: string | null; styleProfileId: string | null } }
  | { type: 'SET_STYLE_PROFILE_ID'; payload: string | null }
  | { type: 'SET_NAME'; payload: string }
  | { type: 'SET_CLIENT_NAME'; payload: string }
  | { type: 'SET_FIELDS'; payload: Partial<RenderTemplateFields> }
  | { type: 'SET_WIREFRAME_URL'; payload: string | null }
  | { type: 'SET_DEPTH_MAP_URL'; payload: string | null }
  | { type: 'SET_SAVING'; payload: boolean }
  | { type: 'SET_SAVE_ERROR'; payload: string | null }
  | { type: 'SET_DIRTY'; payload: boolean }
  | { type: 'SET_PREVIEWING'; payload: boolean }
  | { type: 'SET_PREVIEW_RESULT'; payload: CompileResult | null }
  | { type: 'SET_PREVIEW_ERROR'; payload: string | null }
  | { type: 'CLEAR_PREVIEW' }
  | { type: 'SET_GENERATING'; payload: boolean }
  | { type: 'SET_GENERATE_STEP'; payload: string }
  | { type: 'SET_GENERATE_RESULT'; payload: GenerateResult | null }
  | { type: 'SET_GENERATE_ERROR'; payload: string | null }
  | { type: 'SET_ACTIVE_SURFACE'; payload: SurfaceKey | null };

const DEFAULT_STATE: BuilderState = {
  name: 'New Project',
  clientName: '',
  fields: { aspectRatio: '16:9' },
  wireframeUrl: null,
  depthMapUrl: null,
  styleProfileId: null,
  saving: false,
  saveError: null,
  isDirty: false,
  previewing: false,
  previewResult: null,
  previewError: null,
  generating: false,
  generateStep: '',
  generateResult: null,
  generateError: null,
  activeSurface: null,
};

function builderReducer(state: BuilderState, action: BuilderAction): BuilderState {
  switch (action.type) {
    case 'LOAD_PROFILE':
      return {
        ...state,
        ...action.payload,
        saving: false,
        saveError: null,
        isDirty: false,
        previewing: false,
        previewResult: null,
        previewError: null,
        generating: false,
        generateResult: null,
        generateError: null,
        activeSurface: null,
      };
    case 'SET_NAME':
      return { ...state, name: action.payload, isDirty: true };
    case 'SET_CLIENT_NAME':
      return { ...state, clientName: action.payload, isDirty: true };
    case 'SET_FIELDS':
      return { ...state, fields: { ...state.fields, ...action.payload }, isDirty: true };
    case 'SET_WIREFRAME_URL':
      return { ...state, wireframeUrl: action.payload };
    case 'SET_DEPTH_MAP_URL':
      return { ...state, depthMapUrl: action.payload };
    case 'SET_SAVING':
      return { ...state, saving: action.payload };
    case 'SET_SAVE_ERROR':
      return { ...state, saveError: action.payload };
    case 'SET_DIRTY':
      return { ...state, isDirty: action.payload };
    case 'SET_PREVIEWING':
      return { ...state, previewing: action.payload, previewError: null, previewResult: null };
    case 'SET_PREVIEW_RESULT':
      return { ...state, previewResult: action.payload, previewing: false, previewError: null };
    case 'SET_PREVIEW_ERROR':
      return { ...state, previewError: action.payload, previewing: false };
    case 'CLEAR_PREVIEW':
      return { ...state, previewResult: null, previewError: null, previewing: false };
    case 'SET_GENERATING':
      return { ...state, generating: action.payload, generateResult: null, generateError: null };
    case 'SET_GENERATE_STEP':
      return { ...state, generateStep: action.payload };
    case 'SET_GENERATE_RESULT':
      return { ...state, generateResult: action.payload, generating: false, generateError: null };
    case 'SET_GENERATE_ERROR':
      return { ...state, generateError: action.payload, generating: false };
    case 'SET_ACTIVE_SURFACE':
      return { ...state, activeSurface: action.payload };
    case 'SET_STYLE_PROFILE_ID':
      return { ...state, styleProfileId: action.payload };
    default:
      return state;
  }
}

export function useProjectBuilder() {
  return useReducer(builderReducer, DEFAULT_STATE);
}
