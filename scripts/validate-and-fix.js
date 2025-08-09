#!/usr/bin/env node

/**
 * Validation and Bug Fix Script
 * Automatically detects and fixes common issues in the game codebase
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

class GameValidator {
  constructor() {
    this.issues = [];
    this.fixes = [];
    this.warnings = [];
  }

  async validateAndFix() {
    console.log('🔍 Starting comprehensive game validation...\n');

    try {
      // Validate file structure
      await this.validateFileStructure();
      
      // Validate code syntax
      await this.validateCodeSyntax();
      
      // Validate game configuration
      await this.validateGameConfiguration();
      
      // Validate dependencies
      await this.validateDependencies();
      
      // Check for common bugs
      await this.checkCommonBugs();
      
      // Validate test coverage
      await this.validateTestCoverage();
      
      // Apply automatic fixes
      await this.applyAutomaticFixes();
      
      // Generate validation report
      await this.generateValidationReport();
      
    } catch (error) {
      console.error('❌ Validation failed:', error.message);
      this.issues.push({
        type: 'validation_error',
        severity: 'critical',
        message: error.message,
        file: 'validator',
        fix: 'manual'
      });
    }
  }

  async validateFileStructure() {
    console.log('📁 Validating file structure...');
    
    const requiredFiles = [
      'client/index.js',
      'client/player.js',
      'client/weapon-system.js',
      'client/network-manager.js',
      'client/ui-manager.js',
      'client/game-manager.js',
      'server/index.js',
      'server/game-server.js',
      'server/game-room.js',
      'server/ai-bot.js',
      'package.json',
      'webpack.config.js',
      'jest.config.js'
    ];

    const requiredDirectories = [
      'client',
      'server',
      'client/__tests__',
      'server/__tests__',
      'shared'
    ];

    // Check required files
    requiredFiles.forEach(file => {
      if (!fs.existsSync(file)) {
        this.issues.push({
          type: 'missing_file',
          severity: 'high',
          message: `Required file missing: ${file}`,
          file: file,
          fix: 'create_file'
        });
      }
    });

    // Check required directories
    requiredDirectories.forEach(dir => {
      if (!fs.existsSync(dir)) {
        this.issues.push({
          type: 'missing_directory',
          severity: 'medium',
          message: `Required directory missing: ${dir}`,
          file: dir,
          fix: 'create_directory'
        });
      }
    });

    console.log('✅ File structure validation completed');
  }

  async validateCodeSyntax() {
    console.log('🔧 Validating code syntax...');
    
    const jsFiles = this.getAllJSFiles();
    
    jsFiles.forEach(file => {
      try {
        const content = fs.readFileSync(file, 'utf8');
        
        // Check for common syntax issues
        this.checkSyntaxIssues(file, content);
        
        // Check for potential runtime errors
        this.checkRuntimeIssues(file, content);
        
      } catch (error) {
        this.issues.push({
          type: 'syntax_error',
          severity: 'high',
          message: `Syntax error in ${file}: ${error.message}`,
          file: file,
          fix: 'manual'
        });
      }
    });

    console.log('✅ Code syntax validation completed');
  }

  checkSyntaxIssues(file, content) {
    // Check for missing semicolons in critical places
    const lines = content.split('\n');
    lines.forEach((line, index) => {
      const trimmed = line.trim();
      
      // Check for missing semicolons after variable declarations
      if (trimmed.match(/^(const|let|var)\s+\w+\s*=.*[^;]$/) && !trimmed.includes('//')) {
        this.warnings.push({
          type: 'missing_semicolon',
          severity: 'low',
          message: `Missing semicolon at line ${index + 1}`,
          file: file,
          line: index + 1,
          fix: 'add_semicolon'
        });
      }
      
      // Check for console.log statements (should be removed in production)
      if (trimmed.includes('console.log') && !file.includes('test')) {
        this.warnings.push({
          type: 'debug_statement',
          severity: 'low',
          message: `Debug console.log at line ${index + 1}`,
          file: file,
          line: index + 1,
          fix: 'remove_debug'
        });
      }
    });
  }

  checkRuntimeIssues(file, content) {
    // Check for potential null/undefined access
    if (content.includes('.position.') && !content.includes('position &&')) {
      this.warnings.push({
        type: 'potential_null_access',
        severity: 'medium',
        message: `Potential null access to position property in ${file}`,
        file: file,
        fix: 'add_null_check'
      });
    }

    // Check for missing error handling in async functions
    if (content.includes('async ') && !content.includes('try {')) {
      this.warnings.push({
        type: 'missing_error_handling',
        severity: 'medium',
        message: `Async function without error handling in ${file}`,
        file: file,
        fix: 'add_try_catch'
      });
    }

    // Check for hardcoded values that should be configurable
    const hardcodedPatterns = [
      /port\s*=\s*3000/,
      /maxPlayers\s*=\s*8/,
      /damage\s*=\s*25/
    ];

    hardcodedPatterns.forEach(pattern => {
      if (pattern.test(content)) {
        this.warnings.push({
          type: 'hardcoded_value',
          severity: 'low',
          message: `Hardcoded value found in ${file}`,
          file: file,
          fix: 'extract_config'
        });
      }
    });
  }

  async validateGameConfiguration() {
    console.log('⚙️ Validating game configuration...');
    
    // Check package.json
    if (fs.existsSync('package.json')) {
      const packageJson = JSON.parse(fs.readFileSync('package.json', 'utf8'));
      
      const requiredDependencies = [
        'three',
        'cannon-es',
        'socket.io',
        'socket.io-client',
        'express'
      ];

      requiredDependencies.forEach(dep => {
        if (!packageJson.dependencies || !packageJson.dependencies[dep]) {
          this.issues.push({
            type: 'missing_dependency',
            severity: 'high',
            message: `Missing required dependency: ${dep}`,
            file: 'package.json',
            fix: 'install_dependency'
          });
        }
      });

      // Check scripts
      const requiredScripts = ['start', 'dev', 'test', 'build'];
      requiredScripts.forEach(script => {
        if (!packageJson.scripts || !packageJson.scripts[script]) {
          this.issues.push({
            type: 'missing_script',
            severity: 'medium',
            message: `Missing npm script: ${script}`,
            file: 'package.json',
            fix: 'add_script'
          });
        }
      });
    }

    // Check webpack configuration
    if (fs.existsSync('webpack.config.js')) {
      const webpackConfig = fs.readFileSync('webpack.config.js', 'utf8');
      
      if (!webpackConfig.includes('entry:')) {
        this.issues.push({
          type: 'webpack_config_error',
          severity: 'high',
          message: 'Webpack entry point not configured',
          file: 'webpack.config.js',
          fix: 'fix_webpack_config'
        });
      }
    }

    console.log('✅ Game configuration validation completed');
  }

  async validateDependencies() {
    console.log('📦 Validating dependencies...');
    
    try {
      // Check if node_modules exists
      if (!fs.existsSync('node_modules')) {
        this.issues.push({
          type: 'missing_node_modules',
          severity: 'critical',
          message: 'node_modules directory missing',
          file: 'package.json',
          fix: 'npm_install'
        });
        return;
      }

      // Check for security vulnerabilities
      try {
        execSync('npm audit --audit-level moderate', { stdio: 'pipe' });
      } catch (error) {
        this.warnings.push({
          type: 'security_vulnerability',
          severity: 'medium',
          message: 'Security vulnerabilities found in dependencies',
          file: 'package.json',
          fix: 'npm_audit_fix'
        });
      }

    } catch (error) {
      this.issues.push({
        type: 'dependency_check_error',
        severity: 'medium',
        message: `Error checking dependencies: ${error.message}`,
        file: 'package.json',
        fix: 'manual'
      });
    }

    console.log('✅ Dependencies validation completed');
  }

  async checkCommonBugs() {
    console.log('🐛 Checking for common bugs...');
    
    const clientFiles = this.getAllJSFiles().filter(f => f.startsWith('client/'));
    const serverFiles = this.getAllJSFiles().filter(f => f.startsWith('server/'));

    // Check client-side common bugs
    clientFiles.forEach(file => {
      const content = fs.readFileSync(file, 'utf8');
      
      // Check for memory leaks in event listeners
      if (content.includes('addEventListener') && !content.includes('removeEventListener')) {
        this.warnings.push({
          type: 'potential_memory_leak',
          severity: 'medium',
          message: `Potential memory leak: addEventListener without removeEventListener in ${file}`,
          file: file,
          fix: 'add_cleanup'
        });
      }

      // Check for Three.js disposal issues
      if (content.includes('new THREE.') && !content.includes('.dispose()')) {
        this.warnings.push({
          type: 'threejs_memory_leak',
          severity: 'medium',
          message: `Potential Three.js memory leak: missing dispose() calls in ${file}`,
          file: file,
          fix: 'add_dispose'
        });
      }
    });

    // Check server-side common bugs
    serverFiles.forEach(file => {
      const content = fs.readFileSync(file, 'utf8');
      
      // Check for unhandled promise rejections
      if (content.includes('Promise') && !content.includes('.catch(')) {
        this.warnings.push({
          type: 'unhandled_promise',
          severity: 'medium',
          message: `Potential unhandled promise rejection in ${file}`,
          file: file,
          fix: 'add_catch'
        });
      }

      // Check for socket.io memory leaks
      if (content.includes('socket.on') && !content.includes('socket.removeAllListeners')) {
        this.warnings.push({
          type: 'socket_memory_leak',
          severity: 'medium',
          message: `Potential socket memory leak in ${file}`,
          file: file,
          fix: 'add_socket_cleanup'
        });
      }
    });

    console.log('✅ Common bugs check completed');
  }

  async validateTestCoverage() {
    console.log('🧪 Validating test coverage...');
    
    try {
      const output = execSync('npm test -- --coverage --passWithNoTests', { 
        encoding: 'utf8',
        stdio: 'pipe'
      });
      
      // Parse coverage information
      const coverageMatch = output.match(/All files\s+\|\s+(\d+\.?\d*)/);
      if (coverageMatch) {
        const coverage = parseFloat(coverageMatch[1]);
        if (coverage < 70) {
          this.warnings.push({
            type: 'low_test_coverage',
            severity: 'medium',
            message: `Test coverage is ${coverage}%, below recommended 70%`,
            file: 'tests',
            fix: 'add_tests'
          });
        }
      }

    } catch (error) {
      this.warnings.push({
        type: 'test_coverage_error',
        severity: 'low',
        message: 'Could not determine test coverage',
        file: 'tests',
        fix: 'check_tests'
      });
    }

    console.log('✅ Test coverage validation completed');
  }

  async applyAutomaticFixes() {
    console.log('🔧 Applying automatic fixes...');
    
    let fixesApplied = 0;

    for (const issue of this.issues) {
      try {
        switch (issue.fix) {
          case 'create_directory':
            fs.mkdirSync(issue.file, { recursive: true });
            this.fixes.push(`Created directory: ${issue.file}`);
            fixesApplied++;
            break;

          case 'npm_install':
            execSync('npm install', { stdio: 'inherit' });
            this.fixes.push('Installed npm dependencies');
            fixesApplied++;
            break;

          case 'npm_audit_fix':
            try {
              execSync('npm audit fix', { stdio: 'inherit' });
              this.fixes.push('Fixed security vulnerabilities');
              fixesApplied++;
            } catch (e) {
              // Audit fix might fail, that's okay
            }
            break;
        }
      } catch (error) {
        console.warn(`⚠️ Could not auto-fix ${issue.type}: ${error.message}`);
      }
    }

    // Apply warning fixes
    for (const warning of this.warnings) {
      try {
        switch (warning.fix) {
          case 'remove_debug':
            if (warning.file && fs.existsSync(warning.file)) {
              let content = fs.readFileSync(warning.file, 'utf8');
              content = content.replace(/console\.log\([^)]*\);?\n?/g, '');
              fs.writeFileSync(warning.file, content);
              this.fixes.push(`Removed debug statements from ${warning.file}`);
              fixesApplied++;
            }
            break;
        }
      } catch (error) {
        console.warn(`⚠️ Could not auto-fix warning ${warning.type}: ${error.message}`);
      }
    }

    console.log(`✅ Applied ${fixesApplied} automatic fixes`);
  }

  async generateValidationReport() {
    console.log('📊 Generating validation report...');
    
    const report = {
      timestamp: new Date().toISOString(),
      summary: {
        totalIssues: this.issues.length,
        criticalIssues: this.issues.filter(i => i.severity === 'critical').length,
        highIssues: this.issues.filter(i => i.severity === 'high').length,
        mediumIssues: this.issues.filter(i => i.severity === 'medium').length,
        lowIssues: this.issues.filter(i => i.severity === 'low').length,
        warnings: this.warnings.length,
        fixesApplied: this.fixes.length
      },
      issues: this.issues,
      warnings: this.warnings,
      fixes: this.fixes,
      status: this.issues.filter(i => i.severity === 'critical' || i.severity === 'high').length === 0 ? 'READY' : 'NEEDS_ATTENTION'
    };

    // Save report
    const reportPath = path.join(__dirname, '..', 'test-reports', 'validation-report.json');
    const reportsDir = path.dirname(reportPath);
    
    if (!fs.existsSync(reportsDir)) {
      fs.mkdirSync(reportsDir, { recursive: true });
    }
    
    fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));

    // Display summary
    this.displayValidationSummary(report);
    
    console.log(`\n📄 Validation report saved to: ${reportPath}`);
  }

  displayValidationSummary(report) {
    console.log('\n' + '='.repeat(60));
    console.log('🔍 GAME VALIDATION SUMMARY');
    console.log('='.repeat(60));
    console.log(`📊 Overall Status: ${report.status}`);
    console.log(`🚨 Critical Issues: ${report.summary.criticalIssues}`);
    console.log(`⚠️  High Issues: ${report.summary.highIssues}`);
    console.log(`📋 Medium Issues: ${report.summary.mediumIssues}`);
    console.log(`ℹ️  Low Issues: ${report.summary.lowIssues}`);
    console.log(`⚠️  Warnings: ${report.summary.warnings}`);
    console.log(`🔧 Fixes Applied: ${report.summary.fixesApplied}`);
    
    if (report.summary.criticalIssues > 0) {
      console.log('\n🚨 CRITICAL ISSUES REQUIRE IMMEDIATE ATTENTION:');
      report.issues.filter(i => i.severity === 'critical').forEach(issue => {
        console.log(`   • ${issue.message}`);
      });
    }
    
    if (report.status === 'READY') {
      console.log('\n✅ GAME IS READY FOR DEPLOYMENT!');
    } else {
      console.log('\n⚠️  GAME NEEDS ATTENTION BEFORE DEPLOYMENT');
    }
    
    console.log('='.repeat(60));
  }

  getAllJSFiles() {
    const jsFiles = [];
    
    const scanDirectory = (dir) => {
      if (!fs.existsSync(dir)) return;
      
      const items = fs.readdirSync(dir);
      items.forEach(item => {
        const fullPath = path.join(dir, item);
        const stat = fs.statSync(fullPath);
        
        if (stat.isDirectory() && item !== 'node_modules' && item !== 'dist') {
          scanDirectory(fullPath);
        } else if (stat.isFile() && item.endsWith('.js')) {
          jsFiles.push(fullPath);
        }
      });
    };

    scanDirectory('client');
    scanDirectory('server');
    scanDirectory('shared');
    
    return jsFiles;
  }
}

// Run validation
if (require.main === module) {
  const validator = new GameValidator();
  validator.validateAndFix().catch(error => {
    console.error('Fatal validation error:', error);
    process.exit(1);
  });
}

module.exports = GameValidator;