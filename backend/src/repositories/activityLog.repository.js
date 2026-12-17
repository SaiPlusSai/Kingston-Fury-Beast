const BaseRepository = require('./base.repository');
const { tableNames } = require('../config/database');
const dynamoDbService = require('../aws/dynamodb.service');

class ActivityLogRepository extends BaseRepository {
  constructor() {
    super(tableNames.activityLogs);
  }

  async create(log) {
    return this.save(log);
  }

  async findReportEvents(reportId) {
    return dynamoDbService.scanAll(this.tableName, {
      FilterExpression: '#type = :type AND entityId = :id',
      ExpressionAttributeNames: { '#type': 'entityType' },
      ExpressionAttributeValues: { ':type': 'report', ':id': reportId },
    });
  }

  async findRecent(limit = 20) {
    const all = await this.findAll();
    return all.sort((a, b) => (b.createdAt > a.createdAt ? 1 : -1)).slice(0, limit);
  }

  async findByEntityType(entityType, limit = 20) {
    const all = await this.findAll();
    return all
      .filter((l) => l.entityType === entityType)
      .sort((a, b) => (b.createdAt > a.createdAt ? 1 : -1))
      .slice(0, limit);
  }
}

module.exports = new ActivityLogRepository();
