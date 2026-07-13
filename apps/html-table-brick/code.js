// HTML Table Brick — Domo Pro Code
// Dataset: ProCode Call Tracking Scored (alias: calls)

//--------------------------------------------------
// Properties
//--------------------------------------------------

var itemsPerPageOptions = [15, 30, 50, 100, 200];

//--------------------------------------------------
// App logic
//--------------------------------------------------

var domo = window.domo;
var $ = window.jQuery;
var Query = window.Query;
var myTable = document.getElementById('myTable');

var DATASET_ALIAS = 'calls';

var columnTitles = {
  call_datetime: 'Call Date / Time',
  contact_name: 'Caller / Location',
  contact_phone: 'Caller Number',
  talk_time: 'Talk Time',
  summary: 'Summary',
  call_status: 'Disposition',
  call_category: 'Category',
};

// Fetched for the Caller / Location cell; not shown as their own columns
var HIDDEN_FIELDS = {
  contact_city: true,
  contact_state: true,
};

// Green = leads, red = bad, grey = unanswered / other
// bg = pill fill, color = text, dot = brighter bullet
var categoryColors = {
  'Sales Lead': { bg: '#c8e6c9', color: '#1b5e20', dot: '#43a047' },
  'Super Lead': { bg: '#a5d6a7', color: '#1b5e20', dot: '#2e7d32' },
  'Service Call': { bg: '#e8f5e9', color: '#2e7d32', dot: '#66bb6a' },
  'Sales Followup': { bg: '#dcedc8', color: '#33691e', dot: '#7cb342' },
  'Spam Call': { bg: '#ffcdd2', color: '#b71c1c', dot: '#f44336' },
  'Wrong Number': { bg: '#ef9a9a', color: '#b71c1c', dot: '#e53935' },
  'Customer Complaint': { bg: '#ffcdd2', color: '#c62828', dot: '#ef5350' },
  'Unanswered Call': { bg: '#e0e0e0', color: '#424242', dot: '#757575' },
  'Abandoned Call': { bg: '#eeeeee', color: '#616161', dot: '#9e9e9e' },
  'Busy Signal': { bg: '#f5f5f5', color: '#757575', dot: '#bdbdbd' },
  'Mailbox full': { bg: '#eeeeee', color: '#616161', dot: '#9e9e9e' },
  Uncategorized: { bg: '#f5f5f5', color: '#757575', dot: '#bdbdbd' },
  '(not set)': { bg: '#fafafa', color: '#9e9e9e', dot: '#bdbdbd' },
  Unknown: { bg: '#f5f5f5', color: '#757575', dot: '#bdbdbd' },
};

var categoryFallback = { bg: '#eceff1', color: '#546e7a', dot: '#90a4ae' };

var SELECT_FIELDS = [
  'call_datetime',
  'contact_name',
  'contact_city',
  'contact_state',
  'contact_phone',
  'talk_time',
  'summary',
  'call_status',
  'call_category',
];

var query = new Query();
query.select(SELECT_FIELDS).limit(1000);

domo
  .get(query.query(DATASET_ALIAS), { format: 'array-of-arrays' })
  .then(chartIt)
  .catch(function (err) {
    console.error('Failed to load table data', err);
    if (myTable) {
      myTable.innerHTML =
        '<caption>Unable to load data. Check manifest mapping and that domo dev is running with a proxy.</caption>';
    }
  });

function formatCallDateTime(value) {
  if (value == null || value === '') return { date: '', time: '', sort: '' };
  var d = new Date(value);
  if (isNaN(d.getTime())) return { date: String(value), time: '', sort: String(value) };

  var months = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ];
  var month = months[d.getMonth()];
  var day = d.getDate();
  var year = d.getFullYear();
  var hours24 = d.getHours();
  var minutes = String(d.getMinutes()).padStart(2, '0');
  var ampm = hours24 >= 12 ? 'PM' : 'AM';
  var hours12 = hours24 % 12;
  if (hours12 === 0) hours12 = 12;

  return {
    date: month + ' ' + day + ', ' + year,
    time: hours12 + ':' + minutes + ' ' + ampm,
    sort: d.getTime(),
  };
}

function formatCallDateTimeHtml(value) {
  var parts = formatCallDateTime(value);
  if (!parts.date) return '';
  var html = '<span class="call-date">' + escapeHtml(parts.date) + '</span>';
  if (parts.time) {
    html += '<br><span class="call-time">' + escapeHtml(parts.time) + '</span>';
  }
  return html;
}

function categoryStyle(value) {
  var key = value == null || value === '' ? '(not set)' : String(value);
  return categoryColors[key] || categoryFallback;
}

function openSummaryModal(text) {
  var overlay = document.getElementById('summary-modal-overlay');
  var body = document.getElementById('summary-modal-body');
  if (!overlay || !body) return;
  body.textContent = text || 'No summary available.';
  overlay.classList.add('is-open');
}

function closeSummaryModal() {
  var overlay = document.getElementById('summary-modal-overlay');
  if (!overlay) return;
  overlay.classList.remove('is-open');
}

function bindSummaryModal() {
  var overlay = document.getElementById('summary-modal-overlay');
  var closeBtn = document.getElementById('summary-modal-close');
  if (closeBtn) {
    closeBtn.addEventListener('click', closeSummaryModal);
  }
  if (overlay) {
    overlay.addEventListener('click', function (e) {
      if (e.target === overlay) closeSummaryModal();
    });
  }
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closeSummaryModal();
  });

  $(myTable).on('click', 'td.summary-cell', function () {
    var full = $(this).attr('data-full-summary') || '';
    openSummaryModal(full);
  });
}

function normalizeColumnKey(name) {
  if (!name) return '';
  var key = String(name);
  if (columnTitles[key] || HIDDEN_FIELDS[key]) return key;
  // Domo sometimes returns display names; map common ones back to aliases
  var byTitle = Object.keys(columnTitles).find(function (alias) {
    return columnTitles[alias] === key;
  });
  return byTitle || key;
}

function cellValue(value) {
  if (value == null) return '';
  var text = String(value).trim();
  return text;
}

function formatLocation(city, state) {
  var c = cellValue(city);
  var s = cellValue(state);
  if (c && s) return c + ', ' + s;
  return c || s;
}

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatCallerLocation(name, city, state) {
  var caller = cellValue(name);
  var location = formatLocation(city, state);
  var html = '<span class="caller-name">' + escapeHtml(caller) + '</span>';
  if (location) {
    html += '<br><span class="caller-location">' + escapeHtml(location) + '</span>';
  }
  return html;
}

function formatCategoryPill(value) {
  var label = cellValue(value) || '(not set)';
  var style = categoryStyle(label);
  return (
    '<span class="category-pill" style="background-color:' +
    style.bg +
    ';color:' +
    style.color +
    '">' +
    '<span class="category-dot" style="background-color:' +
    style.dot +
    '"></span>' +
    '<span class="category-label">' +
    escapeHtml(label) +
    '</span>' +
    '</span>'
  );
}

function chartIt(theData) {
  var columnKeys = theData.columns.map(normalizeColumnKey);
  var cityIdx = columnKeys.indexOf('contact_city');
  var stateIdx = columnKeys.indexOf('contact_state');

  var colNames = theData.columns.map(function (name, index) {
    var key = columnKeys[index];
    var col = { title: columnTitles[key] || name };

    if (HIDDEN_FIELDS[key]) {
      col.visible = false;
      col.title = key;
    }

    if (key === 'call_datetime') {
      col.className = 'call-datetime-cell';
      col.render = function (data, type) {
        if (type !== 'display') return formatCallDateTime(data).sort;
        return formatCallDateTimeHtml(data);
      };
    }
    if (key === 'contact_name') {
      col.className = 'caller-location-cell';
      col.render = function (data, type, row) {
        if (type !== 'display') return cellValue(data);
        var city = cityIdx >= 0 ? row[cityIdx] : '';
        var state = stateIdx >= 0 ? row[stateIdx] : '';
        return formatCallerLocation(data, city, state);
      };
    }
    if (key === 'talk_time') {
      col.className = 'talk-time-cell';
    }
    if (key === 'summary') {
      col.createdCell = function (td, cellData) {
        var text = cellData == null ? '' : String(cellData);
        $(td)
          .addClass('summary-cell')
          .attr('data-full-summary', text)
          .attr('title', text ? 'Click to view full summary' : '');
      };
    }
    if (key === 'call_category') {
      col.render = function (data, type) {
        if (type !== 'display') return cellValue(data);
        return formatCategoryPill(data);
      };
    }
    return col;
  });

  var dateIdx = columnKeys.indexOf('call_datetime');

  $(myTable).DataTable({
    data: theData.rows,
    lengthMenu: itemsPerPageOptions,
    columns: colNames,
    order: dateIdx >= 0 ? [[dateIdx, 'desc']] : [],
  });
}

bindSummaryModal();
