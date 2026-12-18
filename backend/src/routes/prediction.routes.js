/**
 * prediction.routes.js
 * ====================
 * REST endpoints serving ML prediction reports and forecasts (BUILD-11 / RF-PRED-008).
 */

const express = require('express');
const { GetObjectCommand, ListObjectsV2Command } = require('@aws-sdk/client-s3');
const { getS3Client } = require('../aws/clients');
const fs = require('fs');
const path = require('path');
const router = express.Router();

const PREDICTION_OUTPUT_DIR = (() => {
  const packaged = path.resolve(__dirname, '../../data/predictions');
  if (fs.existsSync(packaged)) return packaged;
  return path.resolve(__dirname, '../../../prediction-service/output');
})();

const ZONES_CONFIG_PATH = (() => {
  const packaged = path.resolve(__dirname, '../../data/predictions/zones.json');
  if (fs.existsSync(packaged)) return packaged;
  return path.resolve(__dirname, '../../../prediction-service/config/zones.json');
})();

const getPackagedReport = () => {
  if (!fs.existsSync(PREDICTION_OUTPUT_DIR)) return null;
  const files = fs
    .readdirSync(PREDICTION_OUTPUT_DIR)
    .filter((f) => f.startsWith('evaluation_report_') && f.endsWith('.json'))
    .sort()
    .reverse();
  if (files.length === 0) return null;
  return {
    file: files[0],
    data: JSON.parse(fs.readFileSync(path.join(PREDICTION_OUTPUT_DIR, files[0]), 'utf8')),
  };
};

let cachedReport;

const dateInLaPaz = () =>
  new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/La_Paz' }).format(new Date());

async function getLatestReport() {
  const bucket = process.env.PREDICTIONS_BUCKET;
  if (!bucket) return getPackagedReport();
  if (cachedReport && cachedReport.expiresAt > Date.now()) return cachedReport.report;

  const s3 = getS3Client();
  const today = dateInLaPaz();
  const earliest = new Date(`${today}T00:00:00Z`);
  earliest.setUTCDate(earliest.getUTCDate() - 29);
  const results = await s3.send(
    new ListObjectsV2Command({
      Bucket: bucket,
      Prefix: 'forecasts/',
      StartAfter: `forecasts/${earliest.toISOString().slice(0, 10)}`,
    }),
  );
  const keys = (results.Contents || [])
    .map((item) => item.Key)
    .filter(
      (key) => /^forecasts\/\d{4}-\d{2}-\d{2}\.json$/.test(key) && key <= `forecasts/${today}.json`,
    )
    .sort();
  const file = keys.at(-1);
  if (!file) return getPackagedReport();

  const object = await s3.send(new GetObjectCommand({ Bucket: bucket, Key: file }));
  const report = { file, data: JSON.parse(await object.Body.transformToString()) };
  cachedReport = { report, expiresAt: Date.now() + 60_000 };
  return report;
}

async function forecastPoints() {
  const report = await getLatestReport();
  const today = dateInLaPaz();
  const zones = JSON.parse(fs.readFileSync(ZONES_CONFIG_PATH, 'utf8')).zones || [];
  const forecasts = zones.flatMap((zone) => {
    const data = report?.data.zones?.[zone.zoneId];
    const forecast = data?.forecast?.find((point) => point.ds === today);
    if (!forecast) return [];
    return [
      {
        zoneId: zone.zoneId,
        name: zone.zoneName,
        latitude: zone.centerLatitude,
        longitude: zone.centerLongitude,
        predictedDailyIncidents: forecast.yhat,
        model: data.forecast_model,
      },
    ];
  });
  const maxIncidents = Math.max(1, ...forecasts.map((point) => point.predictedDailyIncidents));
  const points = forecasts.map((point) => {
    const intensity = point.predictedDailyIncidents / maxIncidents;
    return {
      ...point,
      intensity,
      riskLevel: intensity > 0.75 ? 'HIGH' : intensity > 0.5 ? 'MEDIUM' : 'LOW',
    };
  });
  return {
    points,
    timestamp: report?.data.timestamp || null,
    forecastDate: today,
    trainingSource: report?.data.training_source || null,
  };
}

/**
 * GET /api/predictions (or /summary)
 * Returns global model comparison metrics (Prophet vs ARIMA vs Baselines).
 */
const handleSummary = async (req, res) => {
  try {
    const report = await getLatestReport();
    if (!report) {
      return res.status(404).json({
        success: false,
        message: 'No prediction evaluation reports found.',
      });
    }

    return res.json({
      success: true,
      reportFile: report.file,
      data: report.data,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve prediction summary.',
    });
  }
};

router.get('/', handleSummary);
router.get('/summary', handleSummary);

/**
 * GET /api/predictions/zones
 * Returns all macrodistrito zones and their geographical definitions.
 */
router.get('/zones', (req, res) => {
  try {
    if (!fs.existsSync(ZONES_CONFIG_PATH)) {
      return res.status(404).json({
        success: false,
        message: 'Zones configuration file not found.',
      });
    }

    const zonesData = JSON.parse(fs.readFileSync(ZONES_CONFIG_PATH, 'utf8'));
    return res.json({
      success: true,
      zones: zonesData.zones || zonesData,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve zones.',
    });
  }
});

/**
 * GET /api/predictions/heatmap
 * Returns geospatial heatmap data for the 7 macrodistritos of La Paz.
 */
router.get('/heatmap', async (req, res, next) => {
  try {
    return res.json({ success: true, ...(await forecastPoints()) });
  } catch (error) {
    return next(error);
  }
});

router.get('/hotspots', async (req, res, next) => {
  try {
    const { points, ...metadata } = await forecastPoints();
    const hotspots = points
      .map((point) => ({
        zoneId: point.zoneId,
        zoneName: point.name,
        center: [point.longitude, point.latitude],
        riskScore: point.intensity,
        riskLevel: point.riskLevel,
        predictedDailyIncidents: point.predictedDailyIncidents,
      }))
      .sort((a, b) => b.riskScore - a.riskScore);
    return res.json({ success: true, hotspots, ...metadata });
  } catch (error) {
    return next(error);
  }
});

/**
 * GET /api/predictions/:zoneId
 * Returns historical evaluation and forecast for a specific macrodistrito zone.
 */
router.get('/:zoneId', async (req, res) => {
  const { zoneId } = req.params;

  try {
    const report = await getLatestReport();
    if (!report) {
      return res.status(404).json({
        success: false,
        message: 'No evaluation reports found.',
      });
    }

    const latestReport = report.data;
    const zoneData = latestReport.zones ? latestReport.zones[zoneId] : null;

    if (!zoneData) {
      const matchedKey = Object.keys(latestReport.zones || {}).find(
        (k) => k.toLowerCase() === zoneId.toLowerCase(),
      );
      if (matchedKey) {
        return res.json({
          success: true,
          zoneId: matchedKey,
          data: latestReport.zones[matchedKey],
        });
      }

      return res.status(404).json({
        success: false,
        message: `Zone '${zoneId}' not found in latest prediction report.`,
      });
    }

    return res.json({
      success: true,
      zoneId,
      data: zoneData,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve zone prediction.',
    });
  }
});

module.exports = router;
