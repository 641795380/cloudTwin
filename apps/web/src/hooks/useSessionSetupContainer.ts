'use client';

import React, { useState, useEffect } from 'react';
import { ConversationMode } from '@language-tutor/shared-types';

interface UseSessionSetupContainerProps {
  onStartSession: (config: {
    mode: ConversationMode;
    scenario: string;
    voice: string;
  }) => void;
}
export function useSessionSetupContainer({
  onStartSession,
}: UseSessionSetupContainerProps) {
  const [mode, setMode] = useState<ConversationMode | null>(null);
  const [scenario, setScenario] = useState<string>('');
  const [voice, setVoice] = useState('Jennifer');

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isMounted, setIsMounted] = useState(false);
  const [isStarting, setIsStarting] = useState(false);

  useEffect(() => {
    setIsMounted(true);
    if (typeof window !== 'undefined') {
      const savedVoice = localStorage.getItem('language-tutor-voice');
      const supportedVoices = ['Jennifer', 'Kai', 'Cherry', 'Serena', 'Nofish'];
      setVoice(savedVoice && supportedVoices.includes(savedVoice) ? savedVoice : 'Jennifer');
    }
  }, []);

  useEffect(() => {
    if (mode === 'ielts') {
      setScenario('ielts-part-1');
    } else if (mode === 'business') {
      setScenario('job-interview');
    } else if (mode === 'casual') {
      setScenario('general-chitchat');
    } else {
      setScenario('');
    }
  }, [mode]);

  const handleStart = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!mode) {
      setErrorMsg('Please select a learning mode to continue.');
      return;
    }

    if (typeof window !== 'undefined') {
      localStorage.setItem('language-tutor-voice', voice);
    }

    setIsStarting(true);
    setTimeout(() => {
      onStartSession({ mode, scenario, voice });
      setIsStarting(false);
    }, 400);
  };

  const isFormValid = mode !== null;

  return {
    mode,
    setMode,
    scenario,
    setScenario,
    voice,
    setVoice,
    errorMsg,
    setErrorMsg,
    isMounted,
    isStarting,
    isFormValid,
    handleStart,
  };
}
