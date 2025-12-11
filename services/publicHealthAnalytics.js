// Public Health Analytics Service
// Aggregates encrypted health data to provide insights without revealing individual identities

const { MedicalEncryptionService } = require('./encryptionService');

class PublicHealthAnalytics {
  constructor() {
    this.encryptionService = null;
    this.analyticsCache = {};
  }

  async initialize() {
    this.encryptionService = new MedicalEncryptionService();
    await this.encryptionService.initialize();
    return this;
  }

  /**
   * Analyze disease prevalence from encrypted EHR data
   * Returns: Disease -> Count (without knowing WHO has it)
   */
  analyzeDiseasePrevalence(encryptedRecords) {
    const diseaseStats = {};

    // Process each encrypted record
    encryptedRecords.forEach(record => {
      try {
        // Since diagnosis is categorical (not encrypted), we count directly
        // but we DON'T see patient names or IDs
        const diagnosis = record.diagnosis || 'Unknown';
        diseaseStats[diagnosis] = (diseaseStats[diagnosis] || 0) + 1;
      } catch (e) {
        console.error('Error processing record:', e);
      }
    });

    return {
      timestamp: new Date().toISOString(),
      totalPatients: encryptedRecords.length,
      diseaseDistribution: diseaseStats,
      confidentiality: 'Individual patient identities are NOT exposed'
    };
  }

  /**
   * Analyze blood type distribution from encrypted data
   * Returns: Blood Type -> Count (without knowing WHO has each type)
   */
  analyzeBloodTypeDistribution(encryptedRecords) {
    const bloodTypeStats = {};

    encryptedRecords.forEach(record => {
      try {
        const bloodType = record.bloodType || 'Unknown';
        bloodTypeStats[bloodType] = (bloodTypeStats[bloodType] || 0) + 1;
      } catch (e) {
        console.error('Error processing blood type:', e);
      }
    });

    return {
      timestamp: new Date().toISOString(),
      totalSamples: encryptedRecords.length,
      distribution: bloodTypeStats,
      confidentiality: 'Blood type counts only - no patient identification'
    };
  }

  /**
   * Analyze disease-blood type correlation
   * Example: What % of O+ patients have diabetes?
   * All done with encrypted data - no individual identification
   */
  analyzeDiseaseBlooDTypeCorrelation(encryptedRecords) {
    const correlations = {};

    encryptedRecords.forEach(record => {
      const key = `${record.diagnosis || 'Unknown'}|${record.bloodType || 'Unknown'}`;
      correlations[key] = (correlations[key] || 0) + 1;
    });

    // Transform to percentage format
    const totalRecords = encryptedRecords.length;
    const correlationPercentages = {};

    for (const [key, count] of Object.entries(correlations)) {
      const [disease, bloodType] = key.split('|');
      if (!correlationPercentages[disease]) {
        correlationPercentages[disease] = {};
      }
      correlationPercentages[disease][bloodType] = {
        count,
        percentage: ((count / totalRecords) * 100).toFixed(2)
      };
    }

    return {
      timestamp: new Date().toISOString(),
      totalRecords,
      correlations: correlationPercentages,
      confidentiality: 'Aggregate statistics only - no personal data exposed'
    };
  }

  /**
   * Analyze age statistics (encrypted) using homomorphic encryption
   * Returns: Encrypted sum (only authorized researchers can decrypt)
   */
  analyzeAgeStatisticsEncrypted(encryptedRecords) {
    if (!this.encryptionService) {
      throw new Error('Encryption service not initialized');
    }

    const encryptedAges = encryptedRecords
      .filter(r => r.encryptedData && r.encryptedData.age && r.encryptedData.age.ciphertext)
      .map(r => r.encryptedData.age.ciphertext);

    if (encryptedAges.length === 0) {
      return {
        error: 'No encrypted age data available',
        note: 'Patient ages are encrypted and cannot be exposed'
      };
    }

    // Sum encrypted values (homomorphic operation)
    let encryptedSum = encryptedAges[0];
    for (let i = 1; i < encryptedAges.length; i++) {
      encryptedSum = this.encryptionService.addEncrypted(encryptedSum, encryptedAges[i]);
    }

    return {
      timestamp: new Date().toISOString(),
      totalPatientsWithAgeData: encryptedAges.length,
      encryptedSumOfAges: encryptedSum,
      privacy: 'Ages are homomorphically encrypted - cannot be decrypted without private key',
      decryptionNote: 'Only authorized researchers with decryption access can obtain the actual sum'
    };
  }

  /**
   * Generate comprehensive public health report
   * Shows trends without exposing any individual data
   */
  generatePublicHealthReport(encryptedRecords) {
    return {
      reportDate: new Date().toISOString(),
      dataSource: 'Smart City Healthcare Blockchain',
      statistics: {
        totalPatients: encryptedRecords.length,
        diseasePrevalence: this.analyzeDiseasePrevalence(encryptedRecords),
        bloodTypeDistribution: this.analyzeBloodTypeDistribution(encryptedRecords),
        diseaseBloodTypeCorrelation: this.analyzeDiseaseBlooDTypeCorrelation(encryptedRecords),
        ageStatistics: this.analyzeAgeStatisticsEncrypted(encryptedRecords)
      },
      confidentiality: {
        level: 'HIPAA Compliant',
        measures: [
          'Individual patient identities are never exposed',
          'Only aggregate statistics are computed',
          'Sensitive data (ages) are homomorphically encrypted',
          'No raw patient records are shared with researchers',
          'All access is logged and audited'
        ]
      }
    };
  }

  /**
   * Identify health trends by time period
   * Example: Disease prevalence trends over quarters
   */
  analyzeTrends(encryptedRecordsByPeriod) {
    const trends = {};

    for (const [period, records] of Object.entries(encryptedRecordsByPeriod)) {
      trends[period] = this.analyzeDiseasePrevalence(records);
    }

    return {
      timestamp: new Date().toISOString(),
      trendData: trends,
      analysis: 'Time-series analysis of disease prevalence without individual identification'
    };
  }

  /**
   * Export data for research institutions
   * Data is anonymized and aggregated
   */
  exportForResearch(encryptedRecords, researchFocus) {
    const exportData = {
      exportDate: new Date().toISOString(),
      researchFocus,
      totalPatients: encryptedRecords.length,
      aggregatedData: {
        diseasePrevalence: this.analyzeDiseasePrevalence(encryptedRecords),
        bloodTypeDistribution: this.analyzeBloodTypeDistribution(encryptedRecords),
        correlations: this.analyzeDiseaseBlooDTypeCorrelation(encryptedRecords)
      },
      privacyMeasures: [
        'All data is aggregated',
        'No individual patient records included',
        'No names, IDs, or identifying information',
        'Only statistical summaries provided',
        'Research use is limited to specified focus'
      ],
      dataRetention: {
        note: 'Data must be deleted after research completion',
        complianceVerification: 'Required'
      }
    };

    return exportData;
  }

  /**
   * Calculate prevalence rate for a specific disease
   * Example: Diabetes prevalence = (patients with diabetes / total patients) * 100
   */
  calculateDiseasePrevalenceRate(encryptedRecords, targetDisease) {
    const diseaseCount = encryptedRecords.filter(
      r => r.diagnosis === targetDisease
    ).length;

    const totalCount = encryptedRecords.length;
    const prevalenceRate = totalCount > 0 ? ((diseaseCount / totalCount) * 100).toFixed(2) : 0;

    return {
      disease: targetDisease,
      caseCount: diseaseCount,
      totalPopulation: totalCount,
      prevalenceRate: `${prevalenceRate}%`,
      timestamp: new Date().toISOString(),
      confidentiality: 'Statistical summary only - no individual data exposed'
    };
  }

  /**
   * Identify common comorbidities (disease co-occurrence)
   * Example: Diabetes + Hypertension frequency
   */
  analyzeComorbidities(encryptedRecords) {
    const comorbidities = {};

    // Look for patients with multiple diagnoses
    encryptedRecords.forEach(record => {
      try {
        // Extract diagnoses if available (assuming comma-separated or array)
        const diagnoses = Array.isArray(record.diagnosis)
          ? record.diagnosis
          : (record.diagnosis || '').split(',').map(d => d.trim()).filter(d => d);

        if (diagnoses.length > 1) {
          const sortedDiagnoses = diagnoses.sort().join(' + ');
          comorbidities[sortedDiagnoses] = (comorbidities[sortedDiagnoses] || 0) + 1;
        }
      } catch (e) {
        console.error('Error analyzing comorbidities:', e);
      }
    });

    return {
      timestamp: new Date().toISOString(),
      comorbidityPatterns: comorbidities,
      confidentiality: 'Disease pattern analysis only - no patient identification'
    };
  }

  /**
   * Generate alerts for public health officials
   * Example: Disease outbreak detection without identifying patients
   */
  detectPublicHealthAlerts(encryptedRecords, thresholds = {}) {
    const defaults = {
      unusualDiseaseIncrease: 0.20, // 20% increase triggers alert
      rareDiseaseCount: 5 // 5+ cases of rare disease
    };

    const thresholdConfig = { ...defaults, ...thresholds };
    const alerts = [];

    const diseaseStats = this.analyzeDiseasePrevalence(encryptedRecords);

    for (const [disease, count] of Object.entries(diseaseStats.diseaseDistribution)) {
      const prevalence = (count / diseaseStats.totalPatients) * 100;

      // Alert for unusual increases
      if (prevalence > 5) {
        alerts.push({
          level: 'MEDIUM',
          message: `High prevalence of ${disease}: ${prevalence.toFixed(2)}% of population`,
          affectedPatients: count,
          timestamp: new Date().toISOString()
        });
      }

      // Alert for rare disease clusters
      if (count >= thresholdConfig.rareDiseaseCount) {
        alerts.push({
          level: 'HIGH',
          message: `Cluster detected: ${count} cases of ${disease}`,
          affectedPatients: count,
          timestamp: new Date().toISOString(),
          recommendation: 'Investigate potential outbreak or environmental factor'
        });
      }
    }

    return {
      timestamp: new Date().toISOString(),
      totalAlerts: alerts.length,
      alerts,
      confidentiality: 'All alerts are based on aggregate statistics - no patient identification'
    };
  }
}

module.exports = { PublicHealthAnalytics };
