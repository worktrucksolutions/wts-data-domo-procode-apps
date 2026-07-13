// For more on how to use Phoenix view the documentation at:
// https://domoapps.github.io/domo-phoenix/

function chartIt(data) {
  var chartType = DomoPhoenix.CHART_TYPE.BAR
  var options = {
    width: 650,
    height: 400,
  }

  var chart = new DomoPhoenix.Chart(chartType, data, options)
  document.getElementById('phoenix-chart').appendChild(chart.canvas)
  chart.render()
}

// Uses manifest field aliases (leadSource, calledAt, dealerNumericId) in queries.
var columns = [
  {
    type: DomoPhoenix.DATA_TYPE.STRING,
    name: 'Lead Source',
    fieldName: 'leadSource',
    mapping: DomoPhoenix.MAPPING.SERIES,
  },
  {
    type: DomoPhoenix.DATA_TYPE.LONG,
    name: 'Year',
    fieldName: 'calledAt',
    dateGrain: 'year',
    mapping: DomoPhoenix.MAPPING.ITEM,
  },
  {
    type: DomoPhoenix.DATA_TYPE.LONG,
    name: 'Count of Dealer Numeric ID',
    fieldName: 'dealerNumericId',
    aggregate: 'count',
    mapping: DomoPhoenix.MAPPING.VALUE,
  },
]

getData('calls', columns)
  .catch(displayError)
  .then(function (data) {
    if (data) {
      var phoenixData = { columns: columns, rows: toPhoenixRows(data, columns) }
      chartIt(phoenixData)
    }
  })

function getData(datasetAlias, columns) {
  var query = {
    fields: getColumnNames(columns),
  }

  processGrains(columns, query)

  var countFields = []
  for (var i in columns) {
    if (columns[i] && columns[i].aggregate === 'count') {
      countFields.push(getFieldName(columns[i]))
    }
  }
  if (countFields.length) {
    query.count = countFields.join(',')
  }

  return domo.get(makeQueryString(datasetAlias, query) + '&limit=1000', {
    format: 'array-of-objects',
  })
}

function makeQueryString(datasetAlias, queryObject) {
  var query = '/data/v2/' + datasetAlias + '?'
  for (var key in queryObject) {
    if (queryObject.hasOwnProperty(key)) {
      var value = queryObject[key]
      if (typeof value === 'object' && value.join != null) {
        value = value.join(',')
      }
      query += '&' + key + '=' + value
    }
  }
  return query
}

function getFieldName(col) {
  return col.fieldName || col.name
}

function getColumnNames(cols) {
  var names = []
  for (var i in cols) {
    if (cols[i]) names.push(getFieldName(cols[i]))
  }
  return names
}

function normalizeRows(data) {
  var rows = Array.isArray(data) ? data : data.rows || []
  if (!rows.length) return []

  if (!Array.isArray(rows[0])) {
    return rows
  }

  var cols = data.columns || []
  var names = cols.map(function (col) {
    return typeof col === 'string' ? col : col.name
  })

  if (!names.length) {
    return rows
  }

  return rows.map(function (row) {
    var obj = {}
    for (var i = 0; i < names.length; i++) {
      obj[names[i]] = row[i]
    }
    return obj
  })
}

function getRowValue(row, col) {
  if (col.aggregate === 'count') {
    return (
      row[col.name] ||
      row['Count of ' + col.fieldName] ||
      row['Count of ' + col.name] ||
      findNumericValue(row, [col.name, col.fieldName])
    )
  }

  if (col.dateGrain) {
    return row[col.name] || row.Year || findNumericValue(row, [col.name, 'Year'])
  }

  return row[col.name] || row[col.fieldName]
}

function findNumericValue(row, skipKeys) {
  for (var key in row) {
    if (!row.hasOwnProperty(key)) continue
    if (skipKeys.indexOf(key) !== -1) continue
    if (/count/i.test(key)) return row[key]
  }
  return undefined
}

function toPhoenixRows(data, columns) {
  var objects = normalizeRows(data)
  return objects.map(function (row) {
    return columns.map(function (col) {
      return getRowValue(row, col)
    })
  })
}

function processGrains(cols, query) {
  var grainColumn = null
  for (var i in cols) {
    if (cols[i] && cols[i].dateGrain != null) {
      grainColumn = cols[i]
      break
    }
  }
  if (grainColumn) {
    query.dategrain = getFieldName(grainColumn) + ' by ' + grainColumn.dateGrain
    var groupBys = []
    for (var j in cols) {
      if (cols[j] && cols[j].type === DomoPhoenix.DATA_TYPE.STRING) {
        groupBys.push(getFieldName(cols[j]))
      }
    }
    query.groupby = groupBys.join(',')
  }
}

function displayError(err) {
  var message = err && err.message ? err.message : String(err)
  document.getElementById('phoenix-chart').textContent =
    'Error loading data: ' + message
}
