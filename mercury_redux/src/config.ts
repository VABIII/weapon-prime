// Environment configuration for venue scraping

export const CONFIG = {
  // Database configurations
  DATABASE: {
    SQLITE_PATH: './data/scraped_venues.db',
    POSTGRESQL: {
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT || '5433'),
      database: process.env.DB_NAME || 'scraped_venues',
      user: process.env.DB_USER || 'your_username',
      password: process.env.DB_PASSWORD || 'your_password'
    },
    MONGODB: {
      uri: process.env.MONGODB_URI || 'mongodb://localhost:27017',
      database: 'scraped_venues'
    }
  },

  // Scraping configurations
  SCRAPING: {
    DEFAULT_SCROLL_DELAY: 3000,
    DEFAULT_MAX_SCROLL_ATTEMPTS: 20,
    DEFAULT_RETRY_ATTEMPTS: 3,
    DEFAULT_TIMEOUT: 10000,
    RESPECTFUL_DELAY_BETWEEN_VENUES: 5000
  },

  // File storage configurations
  STORAGE: {
    DATA_DIRECTORY: './data',
    DEFAULT_SAVE_METHODS: ['json', 'csv'],
    BACKUP_ENABLED: true,
    MAX_BACKUP_FILES: 10
  },

  // Git repository configurations for external commits
  GIT: {
    EXTERNAL_REPO_PATH: process.env.EXTERNAL_GIT_REPO_PATH || '', // Path to external git repository
    AUTO_COMMIT: process.env.GIT_AUTO_COMMIT === 'true',           // Auto-commit after scraping
    AUTO_PUSH: process.env.GIT_AUTO_PUSH === 'true',              // Auto-push after commit
    BRANCH: process.env.GIT_BRANCH || 'main',                     // Branch to commit to
    COMMIT_AUTHOR_NAME: process.env.GIT_AUTHOR_NAME || '',        // Git author name (optional)
    COMMIT_AUTHOR_EMAIL: process.env.GIT_AUTHOR_EMAIL || '',      // Git author email (optional)
    TARGET_SUBDIR: process.env.GIT_TARGET_SUBDIR || 'data'        // Subdirectory in external repo
  },

  // Venue-specific configurations
  VENUES: {
    caverns: {
      name: 'The Caverns',
      baseUrl: 'https://www.thecaverns.com/shows',
      eventSelector: '.eventColl-item',
      maxScrollAttempts: 20,
      scrollDelay: 3000,
      retryAttempts: 3,
      saveMethods: ['json', 'csv', 'sqlite']
    }
    // Add more venues here as needed
  }
};

// Environment-specific overrides
if (process.env.NODE_ENV === 'production') {
  CONFIG.SCRAPING.DEFAULT_SCROLL_DELAY = 5000; // Slower for production
  CONFIG.SCRAPING.DEFAULT_MAX_SCROLL_ATTEMPTS = 10; // Fewer attempts
  CONFIG.STORAGE.DEFAULT_SAVE_METHODS = ['json', 'csv', 'sqlite']; // More storage options
}

if (process.env.NODE_ENV === 'development') {
  CONFIG.SCRAPING.DEFAULT_SCROLL_DELAY = 2000; // Faster for development
  CONFIG.SCRAPING.DEFAULT_MAX_SCROLL_ATTEMPTS = 5; // Fewer attempts for testing
}
