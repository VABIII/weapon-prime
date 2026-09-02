# Database Helpers Directory Structure

The `src/database-helpers/` directory has been restructured into individual files for better organization and maintainability.

## Directory Structure

```
src/database-helpers/
├── index.ts          # Main entry point with unified save function
├── sqlite.ts         # SQLite database functions
├── postgresql.ts     # PostgreSQL database functions
├── sqlserver.ts      # SQL Server database functions
├── mongodb.ts        # MongoDB database functions
├── files.ts          # File-based storage (JSON & CSV)
└── utils.ts          # Data validation and utility functions
```

## File Contents

### `index.ts`
- Main entry point that exports all database functions
- Contains the unified `saveScrapedData()` function
- Handles routing to appropriate database functions based on method parameter

### `sqlite.ts`
- `saveToSQLite()` - Save data to SQLite database
- `queryEventsFromSQLite()` - Query events from SQLite database
- Uses `sqlite3` and `sqlite` packages

### `postgresql.ts`
- `saveToPostgreSQL()` - Save data to PostgreSQL database
- Uses `pg` package with connection pooling
- Environment variables: `DB_USER`, `DB_HOST`, `DB_NAME`, `DB_PASSWORD`, `DB_PORT`

### `sqlserver.ts`
- `saveToSQLServer()` - Save data to SQL Server database
- Uses `mssql` package
- Environment variables: `SQLSERVER_USER`, `SQLSERVER_PASSWORD`, `SQLSERVER_HOST`, `SQLSERVER_DATABASE`, `SQLSERVER_PORT`, `SQLSERVER_ENCRYPT`, `SQLSERVER_TRUST_CERT`

### `mongodb.ts`
- `saveToMongoDB()` - Save data to MongoDB database
- Uses `mongodb` package
- Environment variable: `MONGODB_URI`

### `files.ts`
- `saveToJSON()` - Save data to JSON file with metadata
- `saveToCSV()` - Save data to CSV file
- Uses `csv-writer` package for CSV generation

### `utils.ts`
- `validateEventData()` - Validate event data structure
- `cleanEventData()` - Clean and normalize event data

## Usage

The restructured system maintains the same API as before:

```typescript
import { saveScrapedData } from './database-helpers';

// Save to multiple databases
await saveScrapedData(events, 'tivoli', ['json', 'csv', 'sqlserver', 'postgresql']);

// Save to specific database
await saveScrapedData(events, 'tivoli', ['sqlserver']);
```

## Benefits

1. **Modularity**: Each database type is in its own file
2. **Maintainability**: Easier to update individual database implementations
3. **Scalability**: Easy to add new database types
4. **Separation of Concerns**: File operations separated from database operations
5. **Clean Imports**: Clear separation between different storage methods
