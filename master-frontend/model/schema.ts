import { appSchema, tableSchema } from '@nozbe/watermelondb'

export const mySchema = appSchema({
  version: 1,
  tables: [
    tableSchema({
      name: 'users',
      columns: [
        { name: 'name', type: 'string' },
        { name: 'email', type: 'string' },
        { name: 'primary_goal', type: 'string', isOptional: true },
        { name: 'created_at', type: 'number' },
        { name: 'updated_at', type: 'number' },
      ]
    }),
    tableSchema({
      name: 'categories',
      columns: [
        { name: 'user_id', type: 'string', isOptional: true, isIndexed: true },
        { name: 'name', type: 'string' },
        { name: 'icon', type: 'string' },
        { name: 'color', type: 'string' },
        { name: 'is_essential', type: 'boolean' },
        { name: 'budget_limit', type: 'number', isOptional: true },
      ]
    }),
    tableSchema({
      name: 'transactions',
      columns: [
        { name: 'user_id', type: 'string', isIndexed: true },
        { name: 'category_id', type: 'string', isIndexed: true },
        { name: 'type', type: 'string' }, // 'INCOME' ou 'EXPENSE'
        { name: 'amount', type: 'number' },
        { name: 'original_currency', type: 'string' },
        { name: 'description', type: 'string' },
        { name: 'date', type: 'number', isIndexed: true },
        { name: 'is_recurring', type: 'boolean' },
        { name: 'location_name', type: 'string', isOptional: true },
        { name: 'travel_city', type: 'string', isOptional: true },
        { name: 'split_with_count', type: 'number' },
      ]
    }),
  ]
})