/* ============================================================
   Global setup entry — bundled to a CLASSIC IIFE and loaded
   FIRST, before any app script. Exposes React / ReactDOM / Chart
   on window so the (classic, non-module) app scripts can read
   them as globals — exactly like the old CDN UMD builds did.
   ------------------------------------------------------------
   Note: under React 18 from npm, createRoot lives in
   'react-dom/client', but the app code calls ReactDOM.createRoot,
   so we merge it onto the ReactDOM global.
   ============================================================ */
import React from 'react';
import * as ReactDOMClient from 'react-dom/client';
import ReactDOM from 'react-dom';
import Chart from 'chart.js/auto';

window.React = React;
window.ReactDOM = Object.assign({}, ReactDOM, { createRoot: ReactDOMClient.createRoot });
window.Chart = Chart;
