'use client'

import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export interface Hook {
  text: string
  score: number
  reason: string
}

export interface Message {
  role: 'user' | 'assistant'
  content: string
}

interface ReelMindState {
  question: string
  audience: 'founder' | 'student' | 'other' | ''
  hooks: [Hook, Hook] | null
  selectedHook: string | null
  answer: string
  p3Messages: Message[]
  p3FinalHook: string
  p3FinalAnswer: string
  p4Messages: Message[]
  finalHook: string
  finalAnswer: string
  scriptId: string | null
  audioUrl: string | null
  videoUrl: string | null
  audioMessages: Message[]

  setQuestion: (q: string) => void
  setAudience: (a: 'founder' | 'student' | 'other' | '') => void
  setHooks: (hooks: [Hook, Hook]) => void
  updateHook: (index: 0 | 1, text: string) => void
  approveHook: (hook: string) => void
  setAnswer: (answer: string) => void
  addP3Message: (msg: Message) => void
  setP3Final: (hook: string, answer: string) => void
  clearP3Messages: () => void
  addP4Message: (msg: Message) => void
  setFinalScript: (hook: string, answer: string) => void
  clearP4Messages: () => void
  setScriptId: (id: string) => void
  setAudioUrl: (url: string) => void
  setVideoUrl: (url: string) => void
  addAudioMessage: (msg: Message) => void
  clearAudioMessages: () => void
  resetAll: () => void
}

const initialState = {
  question: '',
  audience: '' as 'founder' | 'student' | 'other' | '',
  hooks: null as [Hook, Hook] | null,
  selectedHook: null as string | null,
  answer: '',
  p3Messages: [] as Message[],
  p3FinalHook: '',
  p3FinalAnswer: '',
  p4Messages: [] as Message[],
  finalHook: '',
  finalAnswer: '',
  scriptId: null as string | null,
  audioUrl: null as string | null,
  videoUrl: null as string | null,
  audioMessages: [] as Message[],
}

export const useReelMind = create<ReelMindState>()(
  persist(
    (set) => ({
      ...initialState,
      setQuestion: (q) => set({ question: q }),
      setAudience: (a) => set({ audience: a }),
      setHooks: (hooks) => set({ hooks }),
      updateHook: (index, text) =>
        set((state) => {
          if (!state.hooks) return {}
          const updated: [Hook, Hook] = [...state.hooks] as [Hook, Hook]
          updated[index] = { ...updated[index], text }
          return { hooks: updated }
        }),
      approveHook: (hook) => set({ selectedHook: hook }),
      setAnswer: (answer) => set({ answer }),
      addP3Message: (msg) => set((state) => ({ p3Messages: [...state.p3Messages, msg] })),
      setP3Final: (hook, answer) => set({ p3FinalHook: hook, p3FinalAnswer: answer }),
      clearP3Messages: () => set({ p3Messages: [] }),
      addP4Message: (msg) => set((state) => ({ p4Messages: [...state.p4Messages, msg] })),
      setFinalScript: (hook, answer) => set({ finalHook: hook, finalAnswer: answer }),
      clearP4Messages: () => set({ p4Messages: [] }),
      setScriptId: (id) => set({ scriptId: id }),
      setAudioUrl: (url) => set({ audioUrl: url }),
      setVideoUrl: (url) => set({ videoUrl: url }),
      addAudioMessage: (msg) => set((state) => ({ audioMessages: [...state.audioMessages, msg] })),
      clearAudioMessages: () => set({ audioMessages: [] }),
      resetAll: () => set({ ...initialState }),
    }),
    {
      name: 'reelmind-session', // localStorage key
      partialize: (state) => ({ // ONLY these 6 fields survive refresh
        finalHook: state.finalHook,
        finalAnswer: state.finalAnswer,
        audioUrl: state.audioUrl,
        scriptId: state.scriptId,
        question: state.question,
        audience: state.audience,
      }),
    }
  )
)

export function ReelMindProvider({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
