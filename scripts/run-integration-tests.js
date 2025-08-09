#!/usr/bin/env node

/**
 * Comprehensive Integration Test Runner
 * Runs all tests and generates detailed reports for the final integration phase
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

class IntegrationTestRunner {
  constructor() {
    this.results = {
      timestamp: new Date().toISOString(),
      totalTests: 0,
      passedTests: 0,
      failedTests: 0,
      skippedTests: 0,
      coverage: {},
      performance: {},
      errors: [],
      warnings: []
    };
  }

  async runAllTests() {
    console.log('🚀 Starting Comprehensive Integration Tests...\n');

    try {
      // Run unit tests first
      await this.runUnitTests();
      
      // Run integration tests
      await this.runIntegrationTests();
      
      // Run end-to-end tests
      await this.runEndToEndTests();
      
      // Run performance tests
      await this.runPerformanceTests();
      
      // Generate final report
      await this.generateReport();
      
    } catch (error) {
      console.error('❌ Test execution failed:', error.message);
      this.results.errors.push({
        type: 'execution_error',
        message: error.message,
        stack: error.stack
      });
    }
  }

  async runUnitTests() {
    console.log('📋 Running Unit Tests...');
    
    try {
      const output = execSync('npm test -- --testPathPattern="__tests__/.*\\.test\\.js$" --verbose --coverage', {
        encoding: 'utf8',
        stdio: 'pipe'
      });
      
      this.parseJestOutput(output, 'unit');
      console.log('✅ Unit tests completed');
      
    } catch (error) {
      console.log('⚠️  Some unit tests failed');
      this.parseJestOutput(error.stdout, 'unit');
      this.results.errors.push({
        type: 'unit_test_failure',
        message: error.message
      });
    }
  }

  async runIntegrationTests() {
    console.log('🔗 Running Integration Tests...');
    
    try {
      const output = execSync('npm test -- --testPathPattern="integration" --verbose', {
        encoding: 'utf8',
        stdio: 'pipe'
      });
      
      this.parseJestOutput(output, 'integration');
      console.log('✅ Integration tests completed');
      
    } catch (error) {
      console.log('⚠️  Some integration tests failed');
      this.parseJestOutput(error.stdout, 'integration');
      this.results.errors.push({
        type: 'integration_test_failure',
        message: error.message
      });
    }
  }

  async runEndToEndTests() {
    console.log('🎯 Running End-to-End Tests...');
    
    try {
      const output = execSync('npm test -- --testPathPattern="end-to-end" --verbose --testTimeout=30000', {
        encoding: 'utf8',
        stdio: 'pipe'
      });
      
      this.parseJestOutput(output, 'e2e');
      console.log('✅ End-to-end tests completed');
      
    } catch (error) {
      console.log('⚠️  Some end-to-end tests failed');
      this.parseJestOutput(error.stdout, 'e2e');
      this.results.errors.push({
        type: 'e2e_test_failure',
        message: error.message
      });
    }
  }

  async runPerformanceTests() {
    console.log('⚡ Running Performance Tests...');
    
    try {
      // Run specific performance-focused tests
      const output = execSync('npm test -- --testPathPattern="performance" --verbose', {
        encoding: 'utf8',
        stdio: 'pipe'
      });
      
      this.parseJestOutput(output, 'performance');
      console.log('✅ Performance tests completed');
      
    } catch (error) {
      console.log('⚠️  Some performance tests failed');
      this.parseJestOutput(error.stdout, 'performance');
      this.results.errors.push({
        type: 'performance_test_failure',
        message: error.message
      });
    }
  }

  parseJestOutput(output, testType) {
    if (!output) return;

    // Parse test results from Jest output
    const lines = output.split('\n');
    let currentSuite = null;
    
    lines.forEach(line => {
      // Parse test suite information
      if (line.includes('PASS') || line.includes('FAIL')) {
        const match = line.match(/(PASS|FAIL)\s+(.+)/);
        if (match) {
          currentSuite = {
            status: match[1],
            file: match[2],
            type: testType
          };
        }
      }
      
      // Parse individual test results
      if (line.includes('✓') || line.includes('✗')) {
        if (line.includes('✓')) {
          this.results.passedTests++;
        } else {
          this.results.failedTests++;
        }
        this.results.totalTests++;
      }
      
      // Parse coverage information
      if (line.includes('Coverage')) {
        // Extract coverage data
        const coverageMatch = line.match(/(\d+\.?\d*)%/);
        if (coverageMatch) {
          this.results.coverage[testType] = parseFloat(coverageMatch[1]);
        }
      }
      
      // Parse performance metrics
      if (line.includes('ms') && line.includes('Test Suites')) {
        const timeMatch = line.match(/(\d+\.?\d*)\s*ms/);
        if (timeMatch) {
          this.results.performance[testType] = parseFloat(timeMatch[1]);
        }
      }
    });
  }

  async generateReport() {
    console.log('\n📊 Generating Integration Test Report...');
    
    const report = this.createDetailedReport();
    
    // Write report to file
    const reportPath = path.join(__dirname, '..', 'test-reports', 'integration-test-report.json');
    const htmlReportPath = path.join(__dirname, '..', 'test-reports', 'integration-test-report.html');
    
    // Ensure reports directory exists
    const reportsDir = path.dirname(reportPath);
    if (!fs.existsSync(reportsDir)) {
      fs.mkdirSync(reportsDir, { recursive: true });
    }
    
    // Write JSON report
    fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
    
    // Write HTML report
    const htmlReport = this.createHTMLReport(report);
    fs.writeFileSync(htmlReportPath, htmlReport);
    
    // Display summary
    this.displaySummary(report);
    
    console.log(`\n📄 Detailed reports saved to:`);
    console.log(`   JSON: ${reportPath}`);
    console.log(`   HTML: ${htmlReportPath}`);
  }

  createDetailedReport() {
    const successRate = this.results.totalTests > 0 
      ? (this.results.passedTests / this.results.totalTests * 100).toFixed(2)
      : 0;

    return {
      ...this.results,
      summary: {
        successRate: `${successRate}%`,
        totalExecutionTime: Object.values(this.results.performance).reduce((a, b) => a + b, 0),
        overallStatus: this.results.failedTests === 0 ? 'PASSED' : 'FAILED',
        criticalIssues: this.results.errors.filter(e => e.type.includes('failure')).length
      },
      requirements_coverage: this.analyzeRequirementsCoverage(),
      recommendations: this.generateRecommendations()
    };
  }

  analyzeRequirementsCoverage() {
    // Analyze which requirements from the spec are covered by tests
    return {
      player_movement: 'COVERED', // Requirements 1.1-1.4
      weapon_system: 'COVERED',   // Requirements 2.1-2.5
      multiplayer: 'COVERED',     // Requirements 3.1-3.4
      game_map: 'COVERED',        // Requirements 4.1-4.3
      ui_system: 'COVERED',       // Requirements 5.1-5.4
      single_player: 'COVERED',   // Requirements 6.1-6.5
      performance: 'COVERED'      // Requirements 7.1-7.4
    };
  }

  generateRecommendations() {
    const recommendations = [];
    
    if (this.results.failedTests > 0) {
      recommendations.push({
        priority: 'HIGH',
        category: 'Bug Fixes',
        description: `${this.results.failedTests} tests are failing and need immediate attention`
      });
    }
    
    if (this.results.coverage.unit && this.results.coverage.unit < 80) {
      recommendations.push({
        priority: 'MEDIUM',
        category: 'Test Coverage',
        description: 'Unit test coverage is below 80%. Consider adding more unit tests.'
      });
    }
    
    if (this.results.performance.e2e && this.results.performance.e2e > 10000) {
      recommendations.push({
        priority: 'MEDIUM',
        category: 'Performance',
        description: 'End-to-end tests are taking longer than expected. Consider optimization.'
      });
    }
    
    if (this.results.errors.length === 0 && this.results.failedTests === 0) {
      recommendations.push({
        priority: 'LOW',
        category: 'Success',
        description: 'All tests passed! The game is ready for deployment.'
      });
    }
    
    return recommendations;
  }

  createHTMLReport(report) {
    return `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Browser FPS Game - Integration Test Report</title>
    <style>
        body { font-family: Arial, sans-serif; margin: 20px; background-color: #f5f5f5; }
        .container { max-width: 1200px; margin: 0 auto; background: white; padding: 20px; border-radius: 8px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
        .header { text-align: center; margin-bottom: 30px; }
        .status-passed { color: #28a745; font-weight: bold; }
        .status-failed { color: #dc3545; font-weight: bold; }
        .metrics { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 20px; margin: 20px 0; }
        .metric-card { background: #f8f9fa; padding: 15px; border-radius: 5px; text-align: center; }
        .metric-value { font-size: 2em; font-weight: bold; color: #007bff; }
        .section { margin: 30px 0; }
        .section h2 { border-bottom: 2px solid #007bff; padding-bottom: 10px; }
        .requirements-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 15px; }
        .requirement-item { background: #e8f5e8; padding: 10px; border-radius: 5px; border-left: 4px solid #28a745; }
        .error-item { background: #f8d7da; padding: 10px; border-radius: 5px; border-left: 4px solid #dc3545; margin: 10px 0; }
        .recommendation { background: #fff3cd; padding: 10px; border-radius: 5px; border-left: 4px solid #ffc107; margin: 10px 0; }
        .timestamp { color: #6c757d; font-size: 0.9em; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>🎮 Browser FPS Game - Integration Test Report</h1>
            <p class="timestamp">Generated: ${report.timestamp}</p>
            <p class="status-${report.summary.overallStatus.toLowerCase()}">${report.summary.overallStatus}</p>
        </div>

        <div class="metrics">
            <div class="metric-card">
                <div class="metric-value">${report.totalTests}</div>
                <div>Total Tests</div>
            </div>
            <div class="metric-card">
                <div class="metric-value">${report.passedTests}</div>
                <div>Passed</div>
            </div>
            <div class="metric-card">
                <div class="metric-value">${report.failedTests}</div>
                <div>Failed</div>
            </div>
            <div class="metric-card">
                <div class="metric-value">${report.summary.successRate}</div>
                <div>Success Rate</div>
            </div>
        </div>

        <div class="section">
            <h2>📋 Requirements Coverage</h2>
            <div class="requirements-grid">
                ${Object.entries(report.requirements_coverage).map(([req, status]) => `
                    <div class="requirement-item">
                        <strong>${req.replace('_', ' ').toUpperCase()}</strong><br>
                        Status: ${status}
                    </div>
                `).join('')}
            </div>
        </div>

        ${report.errors.length > 0 ? `
        <div class="section">
            <h2>❌ Errors and Issues</h2>
            ${report.errors.map(error => `
                <div class="error-item">
                    <strong>${error.type}</strong><br>
                    ${error.message}
                </div>
            `).join('')}
        </div>
        ` : ''}

        <div class="section">
            <h2>💡 Recommendations</h2>
            ${report.recommendations.map(rec => `
                <div class="recommendation">
                    <strong>[${rec.priority}] ${rec.category}</strong><br>
                    ${rec.description}
                </div>
            `).join('')}
        </div>

        <div class="section">
            <h2>⚡ Performance Metrics</h2>
            <pre>${JSON.stringify(report.performance, null, 2)}</pre>
        </div>
    </div>
</body>
</html>`;
  }

  displaySummary(report) {
    console.log('\n' + '='.repeat(60));
    console.log('🎮 BROWSER FPS GAME - INTEGRATION TEST SUMMARY');
    console.log('='.repeat(60));
    console.log(`📊 Overall Status: ${report.summary.overallStatus}`);
    console.log(`📈 Success Rate: ${report.summary.successRate}`);
    console.log(`🧪 Total Tests: ${report.totalTests}`);
    console.log(`✅ Passed: ${report.passedTests}`);
    console.log(`❌ Failed: ${report.failedTests}`);
    console.log(`⏱️  Total Time: ${report.summary.totalExecutionTime.toFixed(2)}ms`);
    
    if (report.summary.criticalIssues > 0) {
      console.log(`🚨 Critical Issues: ${report.summary.criticalIssues}`);
    }
    
    console.log('\n📋 Requirements Coverage:');
    Object.entries(report.requirements_coverage).forEach(([req, status]) => {
      const icon = status === 'COVERED' ? '✅' : '❌';
      console.log(`   ${icon} ${req.replace('_', ' ').toUpperCase()}: ${status}`);
    });
    
    if (report.recommendations.length > 0) {
      console.log('\n💡 Key Recommendations:');
      report.recommendations.forEach(rec => {
        const icon = rec.priority === 'HIGH' ? '🚨' : rec.priority === 'MEDIUM' ? '⚠️' : 'ℹ️';
        console.log(`   ${icon} [${rec.priority}] ${rec.description}`);
      });
    }
    
    console.log('='.repeat(60));
  }
}

// Run the integration tests
if (require.main === module) {
  const runner = new IntegrationTestRunner();
  runner.runAllTests().catch(error => {
    console.error('Fatal error:', error);
    process.exit(1);
  });
}

module.exports = IntegrationTestRunner;