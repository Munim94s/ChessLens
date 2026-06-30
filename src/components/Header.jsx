import React, { useState } from 'react';
import './Header.css';

export default function Header({
  isEngineReady,
  isLoading,
  isAnalyzing,
  setIsAnalyzing,
  onReset,
  onFlip,
  onLoadFen,
  analysisDepth,
  setAnalysisDepth,
  engineModel,
  setEngineModel,
  models,
}) {
  const [showDepthMenu, setShowDepthMenu] = useState(false);
  const [showModelMenu, setShowModelMenu] = useState(false);
  const DEPTH_OPTIONS = [10, 15, 18, 20, 24, 28];

  const currentModel = models?.find(m => m.id === engineModel) || models?.[0];

  return (
    <header className="header">
      <div className="header-left">
        <div className="logo">
          <span className="logo-icon">♟</span>
          <div className="logo-text">
            <span className="logo-title">ChessLens</span>
            <span className="logo-sub">Analysis Engine</span>
          </div>
        </div>
      </div>

      <div className="header-center">
        <div className="status-bar">
          <div className={`status-dot ${isLoading ? 'loading' : isEngineReady ? (isAnalyzing ? 'active' : 'idle') : 'loading'}`} />
          <span className="status-text">
            {isLoading ? 'Loading engine…' :
              !isEngineReady ? 'Engine error' :
              isAnalyzing ? 'Analyzing…' : 'Paused'}
          </span>
        </div>
      </div>

      <div className="header-right">
        {/* Engine Model Selector */}
        <div className="model-control" onMouseLeave={() => setShowModelMenu(false)}>
          <button
            className="header-btn model-btn"
            onClick={() => setShowModelMenu(d => !d)}
            title="Select engine model"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="3"/>
              <path d="M12 1v4M12 19v4M4.22 4.22l2.83 2.83M16.95 16.95l2.83 2.83M1 12h4M19 12h4M4.22 19.78l2.83-2.83M16.95 7.05l2.83-2.83"/>
            </svg>
            <span className="model-btn-label">{currentModel?.label ?? 'Engine'}</span>
            <svg className="chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="6 9 12 15 18 9"/>
            </svg>
          </button>
          {showModelMenu && (
            <div className="model-dropdown">
              <div className="dropdown-label">Engine Model</div>
              {models?.map(model => (
                <button
                  key={model.id}
                  className={`model-option ${engineModel === model.id ? 'selected' : ''}`}
                  onClick={() => {
                    setEngineModel(model.id);
                    setShowModelMenu(false);
                  }}
                >
                  <div className="model-option-info">
                    <span className="model-option-name">
                      {model.label}
                      {model.isDefault && <span className="default-tag">default</span>}
                    </span>
                    <span className="model-option-desc">{model.description}</span>
                  </div>
                  {engineModel === model.id && (
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                      <polyline points="20 6 9 17 4 12"/>
                    </svg>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Depth Selector */}
        <div className="depth-control" onMouseLeave={() => setShowDepthMenu(false)}>
          <button
            className="header-btn depth-btn"
            onClick={() => setShowDepthMenu(d => !d)}
            title="Analysis depth"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="8" y1="6" x2="21" y2="6"/>
              <line x1="8" y1="12" x2="21" y2="12"/>
              <line x1="8" y1="18" x2="21" y2="18"/>
              <line x1="3" y1="6" x2="3.01" y2="6"/>
              <line x1="3" y1="12" x2="3.01" y2="12"/>
              <line x1="3" y1="18" x2="3.01" y2="18"/>
            </svg>
            <span>D{analysisDepth}</span>
            <svg className="chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="6 9 12 15 18 9"/>
            </svg>
          </button>
          {showDepthMenu && (
            <div className="depth-dropdown">
              <div className="dropdown-label">Analysis Depth</div>
              {DEPTH_OPTIONS.map(d => (
                <button
                  key={d}
                  className={`depth-option ${analysisDepth === d ? 'selected' : ''}`}
                  onClick={() => { setAnalysisDepth(d); setShowDepthMenu(false); }}
                >
                  <span>Depth {d}</span>
                  {analysisDepth === d && (
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                      <polyline points="20 6 9 17 4 12"/>
                    </svg>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Analysis Toggle */}
        <button
          className={`header-btn toggle-btn ${isAnalyzing ? 'active' : ''}`}
          onClick={() => setIsAnalyzing(a => !a)}
          title={isAnalyzing ? 'Pause analysis' : 'Resume analysis'}
        >
          {isAnalyzing ? (
            <svg viewBox="0 0 24 24" fill="currentColor">
              <rect x="6" y="4" width="4" height="16" rx="1"/>
              <rect x="14" y="4" width="4" height="16" rx="1"/>
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" fill="currentColor">
              <polygon points="5 3 19 12 5 21 5 3"/>
            </svg>
          )}
          <span>{isAnalyzing ? 'Pause' : 'Analyze'}</span>
        </button>

        {/* Load FEN */}
        <button className="header-btn icon-btn" onClick={onLoadFen} title="Load FEN position">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polyline points="16 16 12 12 8 16"/>
            <line x1="12" y1="12" x2="12" y2="21"/>
            <path d="M20.39 18.39A5 5 0 0 0 18 9h-1.26A8 8 0 1 0 3 16.3"/>
          </svg>
          <span>Load FEN</span>
        </button>

        {/* Flip Board */}
        <button className="header-btn icon-btn" onClick={onFlip} title="Flip board">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polyline points="17 1 21 5 17 9"/>
            <path d="M3 11V9a4 4 0 0 1 4-4h14"/>
            <polyline points="7 23 3 19 7 15"/>
            <path d="M21 13v2a4 4 0 0 1-4 4H3"/>
          </svg>
          <span>Flip</span>
        </button>

        {/* Reset */}
        <button className="header-btn icon-btn reset-btn" onClick={onReset} title="New game">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polyline points="1 4 1 10 7 10"/>
            <path d="M3.51 15a9 9 0 1 0 .49-3.03"/>
          </svg>
          <span>New</span>
        </button>
      </div>
    </header>
  );
}
