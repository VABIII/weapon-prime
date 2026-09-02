# Database Configuration Guide

This project supports multiple database backends for storing scraped venue data.

## Supported Databases

### 1. SQLite (Default)
- **File**: `./data/scraped_venues.db`
- **Configuration**: No configuration needed
- **Usage**: `['sqlite']`

### 2. PostgreSQL
- **Configuration**: Set environment variables
- **Usage**: `['postgresql']`

Environment Variables:
```
DB_USER=your_postgres_username
DB_HOST=localhost
DB_NAME=scraped_venues
DB_PASSWORD=your_postgres_password
DB_PORT=5433
```

### 3. SQL Server
- **Configuration**: Set environment variables
- **Usage**: `['sqlserver']`

Environment Variables:
```
SQLSERVER_USER=your_sqlserver_username
SQLSERVER_PASSWORD=your_sqlserver_password
SQLSERVER_HOST=localhost
SQLSERVER_DATABASE=scraped_venues
SQLSERVER_PORT=1433
SQLSERVER_ENCRYPT=false
SQLSERVER_TRUST_CERT=true
```

### 4. MongoDB
- **Configuration**: Set environment variables
- **Usage**: `['mongodb']`

Environment Variables:
```
MONGODB_URI=mongodb://localhost:27017
```

## Usage Examples

### Single Database
```typescript
await saveScrapedData(events, 'tivoli', ['sqlserver']);
```

### Multiple Databases
```typescript
await saveScrapedData(events, 'tivoli', ['json', 'csv', 'sqlserver', 'postgresql']);
```

### All Databases
```typescript
await saveScrapedData(events, 'tivoli', ['json', 'csv', 'sqlite', 'postgresql', 'sqlserver', 'mongodb']);
```

## Database Schema

All databases use the same schema structure:

| Column | Type | Description |
|--------|------|-------------|
| id | Primary Key | Auto-incrementing ID |
| venue_name | String | Name of the venue |
| index_number | Integer | Event index |
| event_venue | String | Event venue name |
| event_artist | String | Event artist/name |
| event_date | String | Event date |
| event_time | String | Event time |
| event_link | String | Event URL |
| event_img_src | String | Event image URL |
| description | String | Event description |
| raw_text | String | Raw scraped text |
| scraped_at | DateTime | Timestamp of scraping |
