/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { ExcelApp } from './apps/ExcelApp';
import { PowerPointApp } from './apps/PowerPointApp';
import { WordApp } from './apps/WordApp';
import { OfficeHub } from './components/OfficeHub';
import {
  computeLabProgress,
  getStoredStudentName,
  LabAppId,
  setStoredStudentName,
} from './data/officeMeta';
import { BiologyLab } from './labs/BiologyLab';
import { ChemistryLab } from './labs/ChemistryLab';
import { IraqGeographyLab } from './labs/IraqGeographyLab';
import { PhysicsLab } from './labs/PhysicsLab';

type ActiveView = 'home' | LabAppId;

function readInitialDark(): boolean {
  try {
    const labTheme = localStorage.getItem('office_lab_theme');
    if (labTheme === 'dark' || labTheme === '"dark"') return true;
    if (labTheme === 'light' || labTheme === '"light"') return false;
    const xlTheme = localStorage.getItem('xl_theme');
    if (xlTheme === '"dark"' || xlTheme === 'dark') return true;
    if (xlTheme === '"light"' || xlTheme === 'light') return false;
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
  } catch {
    return false;
  }
}

export default function App() {
  const [activeApp, setActiveApp] = useState<ActiveView>('home');
  const [openExamOnLaunch, setOpenExamOnLaunch] = useState<boolean>(false);
  const [studentName, setStudentName] = useState<string>(() => getStoredStudentName());
  const [dark, setDark] = useState<boolean>(readInitialDark);
  const [progressTick, setProgressTick] = useState<number>(0);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    try {
      localStorage.setItem('office_lab_theme', dark ? 'dark' : 'light');
      localStorage.setItem('xl_theme', JSON.stringify(dark ? 'dark' : 'light'));
    } catch {
      // ignore storage quota errors
    }
  }, [dark]);

  const handleStudentNameChange = useCallback((name: string) => {
    const saved = setStoredStudentName(name);
    setStudentName(saved);
  }, []);

  const handleToggleDark = useCallback(() => {
    setDark((prev) => !prev);
  }, []);

  const handleProgressChange = useCallback(() => {
    setProgressTick((t) => t + 1);
  }, []);

  const handleOpenApp = useCallback((app: LabAppId, openExams = false) => {
    setOpenExamOnLaunch(openExams);
    setActiveApp(app);
  }, []);

  const handleGoHome = useCallback(() => {
    setOpenExamOnLaunch(false);
    setProgressTick((t) => t + 1);
    setActiveApp('home');
  }, []);

  const progress = useMemo(() => {
    void progressTick;
    return computeLabProgress();
  }, [progressTick]);

  if (activeApp === 'word') {
    return (
      <WordApp
        studentName={studentName}
        onStudentNameChange={handleStudentNameChange}
        dark={dark}
        onToggleDark={handleToggleDark}
        onGoHome={handleGoHome}
        onProgressChange={handleProgressChange}
        openExamCatalogOnMount={openExamOnLaunch}
      />
    );
  }

  if (activeApp === 'excel') {
    return (
      <ExcelApp
        studentName={studentName}
        onStudentNameChange={handleStudentNameChange}
        dark={dark}
        onToggleDark={handleToggleDark}
        onGoHome={handleGoHome}
        onProgressChange={handleProgressChange}
        openExamCatalogOnMount={openExamOnLaunch}
      />
    );
  }

  if (activeApp === 'powerpoint') {
    return (
      <PowerPointApp
        studentName={studentName}
        onStudentNameChange={handleStudentNameChange}
        dark={dark}
        onToggleDark={handleToggleDark}
        onGoHome={handleGoHome}
        onProgressChange={handleProgressChange}
        openExamCatalogOnMount={openExamOnLaunch}
      />
    );
  }

  if (activeApp === 'physics') {
    return (
      <PhysicsLab
        studentName={studentName}
        dark={dark}
        onToggleDark={handleToggleDark}
        onGoHome={handleGoHome}
        onProgressChange={handleProgressChange}
      />
    );
  }

  if (activeApp === 'chemistry') {
    return (
      <ChemistryLab
        studentName={studentName}
        dark={dark}
        onToggleDark={handleToggleDark}
        onGoHome={handleGoHome}
        onProgressChange={handleProgressChange}
      />
    );
  }

  if (activeApp === 'biology') {
    return (
      <BiologyLab
        studentName={studentName}
        dark={dark}
        onToggleDark={handleToggleDark}
        onGoHome={handleGoHome}
        onProgressChange={handleProgressChange}
      />
    );
  }

  if (activeApp === 'geography') {
    return (
      <IraqGeographyLab
        studentName={studentName}
        dark={dark}
        onToggleDark={handleToggleDark}
        onGoHome={handleGoHome}
        onProgressChange={handleProgressChange}
      />
    );
  }

  return (
    <OfficeHub
      studentName={studentName}
      onStudentNameChange={handleStudentNameChange}
      progress={progress}
      dark={dark}
      onToggleDark={handleToggleDark}
      onOpenApp={handleOpenApp}
    />
  );
}
