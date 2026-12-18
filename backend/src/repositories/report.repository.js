const BaseRepository = require('./base.repository');
const { tableNames } = require('../config/database');
const dynamoDbService = require('../aws/dynamodb.service');
const { isLocalDynamoEndpoint } = require('../utils/localDynamoEndpoint');

class ReportRepository extends BaseRepository {
  constructor() {
    super(tableNames.reports);
  }

  async findById(reportId, options) {
    return super.findById('reportId', reportId, options);
  }

  async create(report) {
    return this.save(report);
  }

  async createIfAbsent(report) {
    return this.save(report, 'reportId');
  }

  async update(reportId, updates) {
    const existing = await this.findById(reportId);
    if (!existing) return null;
    const updated = { ...existing, ...updates, updatedAt: new Date().toISOString() };
    return this.save(updated);
  }

  async findByUserId(userId) {
    const all = await this.findAll();
    return all.filter((r) => r.userId === userId).sort((a, b) => (b.createdAt > a.createdAt ? 1 : -1));
  }

  async countByCityCode(cityCode) {
    const all = await this.findAll();
    return all.filter((report) => report.cityCode === cityCode).length;
  }

  async findUserPage(userId, { statuses = [], categories = [], limit, lastKey }) {
    const local = isLocalDynamoEndpoint();
    if (local && this.localUserPageScanUntil > Date.now()) {
      return this.scanLocalUserPage(userId, { statuses, categories, limit, lastKey });
    }
    const names = { '#user': 'userId' };
    const values = { ':user': userId };
    const filters = [];
    for (const [field, entries] of [['status', statuses], ['category', categories]]) {
      if (!entries.length) continue;
      names['#' + field] = field;
      const tokens = entries.map((value, index) => {
        const token = ':' + field + index;
        values[token] = value;
        return token;
      });
      filters.push('#' + field + ' IN (' + tokens.join(', ') + ')');
    }
    const items = [];
    let key = lastKey;
    do {
      let page;
      try {
        page = await dynamoDbService.queryPage(this.tableName, {
          IndexName: 'GSI_UserIdCreatedAt',
          KeyConditionExpression: '#user = :user',
          ExpressionAttributeNames: names,
          ExpressionAttributeValues: values,
          ...(filters.length ? { FilterExpression: filters.join(' AND ') } : {}),
          ScanIndexForward: false,
          Limit: limit - items.length,
          ...(key ? { ExclusiveStartKey: key } : {}),
        });
      } catch (error) {
        if (!local) throw error;
        this.localUserPageScanUntil = Date.now() + 60000;
        return this.scanLocalUserPage(userId, { statuses, categories, limit, lastKey });
      }
      items.push(...page.items);
      key = page.lastKey;
    } while (key && items.length < limit);
    return { items, lastKey: key };
  }

  async scanLocalUserPage(userId, { statuses, categories, limit, lastKey }) {
    const compare = (a, b) =>
      b.createdAt.localeCompare(a.createdAt) || b.reportId.localeCompare(a.reportId);
    const reports = (await dynamoDbService.scanAll(this.tableName))
      .filter((r) => r.userId === userId && typeof r.createdAt === 'string' &&
        typeof r.reportId === 'string' &&
        (!statuses.length || statuses.includes(r.status)) &&
        (!categories.length || categories.includes(r.category)))
      .sort(compare)
      .filter((r) => !lastKey || compare(r, lastKey) > 0);
    const items = reports.slice(0, limit);
    const last = items[items.length - 1];
    return {
      items,
      lastKey: reports.length > limit && last
        ? { userId, createdAt: last.createdAt, reportId: last.reportId }
        : null,
    };
  }

  async findWithFilters(filters = {}, { allPages = false } = {}) {
    let items = allPages
      ? await dynamoDbService.scanAll(this.tableName)
      : await this.findAll();

    if (filters.userId) items = items.filter((r) => r.userId === filters.userId);
    if (filters.status) items = items.filter((r) => r.status === filters.status);
    if (filters.category) items = items.filter((r) => r.category === filters.category);
    if (filters.priority) items = items.filter((r) => r.priority === filters.priority);

    if (filters.search) {
      const term = filters.search.toLowerCase();
      items = items.filter(
        (r) =>
          r.title?.toLowerCase().includes(term) ||
          r.description?.toLowerCase().includes(term) ||
          r.location?.toLowerCase().includes(term) ||
          r.cityCode?.toLowerCase().includes(term) ||
          r.reportId?.toLowerCase().includes(term),
      );
    }

    items.sort((a, b) => (b.createdAt > a.createdAt ? 1 : -1));
    return items;
  }
}

module.exports = new ReportRepository();
