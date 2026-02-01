'use client';

import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import {
    Monitor,
    Tablet,
    Smartphone,
    RefreshCw,
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface StaticPreviewProps {
    code: string;
    schema?: {
        name: string;
        componentType: string;
        fields: Array<{
            name: string;
            label: string;
            type: string;
            required: boolean;
            placeholder?: string;
            options?: Array<string | { label: string; value: string }>;
        }>;
        actions?: string[];
        rows?: any[];
    };
    className?: string;
}

type DeviceSize = 'mobile' | 'tablet' | 'desktop';

const deviceSizes: Record<DeviceSize, { width: string; label: string; icon: React.ElementType }> = {
    mobile: { width: '375px', label: 'Mobile', icon: Smartphone },
    tablet: { width: '768px', label: 'Tablet', icon: Tablet },
    desktop: { width: '100%', label: 'Desktop', icon: Monitor },
};

/**
 * StaticPreview - Generates a static HTML/CSS preview from schema
 * No JavaScript execution - pure visual representation
 */
export function StaticPreview({ code, schema, className }: StaticPreviewProps) {
    const [deviceSize, setDeviceSize] = React.useState<DeviceSize>('desktop');
    const [key, setKey] = React.useState(0);

    // Generate static HTML from schema or parse from code
    const staticHTML = useMemo(() => {
        if (schema) {
            return generateHTMLFromSchema(schema);
        }
        // Try to extract form structure from the code
        return generateHTMLFromCode(code);
    }, [schema, code]);

    const selectedDevice = deviceSizes[deviceSize];

    return (
        <div className={cn('flex flex-col h-full', className)}>
            {/* Toolbar */}
            <div className="flex items-center justify-between px-4 py-3 bg-dark-800/50 border-b border-dark-700/50 rounded-t-xl">
                <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-green-400" />
                    <span className="text-sm font-medium text-dark-200">Static Preview</span>
                    <span className="text-xs text-dark-500">(UI Only)</span>
                </div>

                <div className="flex items-center gap-1">
                    {/* Device Size Toggles */}
                    <div className="flex items-center gap-1 mr-3 p-1 bg-dark-900/50 rounded-lg">
                        {(Object.keys(deviceSizes) as DeviceSize[]).map((size) => {
                            const { icon: Icon, label } = deviceSizes[size];
                            return (
                                <button
                                    key={size}
                                    onClick={() => setDeviceSize(size)}
                                    className={cn(
                                        'p-1.5 rounded transition-colors',
                                        deviceSize === size
                                            ? 'bg-primary-500/20 text-primary-400'
                                            : 'text-dark-400 hover:text-dark-200'
                                    )}
                                    title={label}
                                >
                                    <Icon className="w-4 h-4" />
                                </button>
                            );
                        })}
                    </div>

                    {/* Refresh Button */}
                    <button
                        onClick={() => setKey(prev => prev + 1)}
                        className="p-2 text-dark-400 hover:text-dark-200 transition-colors"
                        title="Refresh Preview"
                    >
                        <RefreshCw className="w-4 h-4" />
                    </button>
                </div>
            </div>

            {/* Preview Area */}
            <div className="flex-1 bg-dark-900/30 overflow-hidden relative rounded-b-xl">
                <div className="h-full flex items-start justify-center p-4 overflow-auto">
                    <motion.div
                        key={key}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        style={{
                            width: selectedDevice.width,
                            maxWidth: '100%',
                            transition: 'width 0.3s ease',
                        }}
                        className="h-full"
                    >
                        <iframe
                            srcDoc={staticHTML}
                            title="Static Form Preview"
                            className="w-full h-full border-0 rounded-lg bg-white shadow-lg"
                            style={{ minHeight: '400px' }}
                        />
                    </motion.div>
                </div>
            </div>
        </div>
    );
}

/**
 * Generate static HTML from schema object
 */
function generateHTMLFromSchema(schema: StaticPreviewProps['schema']): string {
    if (!schema) return getEmptyPreviewHTML();

    const componentType = (schema.componentType || 'Form').toLowerCase();

    // Route to the appropriate renderer based on component type
    if (componentType === 'table') {
        return generateTableHTML(schema);
    } else if (componentType === 'list') {
        return generateListHTML(schema);
    } else {
        return generateFormHTML(schema);
    }
}

/**
 * Generate HTML for Table components
 * Renders a responsive data table with:
 * - Header row from field labels
 * - Data rows from schema.rows (AI-generated sample data)
 * - Action buttons if specified
 */
function generateTableHTML(schema: StaticPreviewProps['schema']): string {
    if (!schema) return getEmptyPreviewHTML();

    const tableTitle = schema.name?.replace(/([A-Z])/g, ' $1').trim() || 'Table';
    const fields = schema.fields || [];
    const rows = schema.rows || [];
    const actions = schema.actions || [];

    const headersHTML = fields.map(f => `<th class="span-th">${f.label || f.name}</th>`).join('');
    const rowsHTML = rows.map(row => {
        const cellsHTML = fields.map(f => `<td class="span-td">${String(row[f.name] ?? '')}</td>`).join('');
        return `<tr class="span-tr">${cellsHTML}</tr>`;
    }).join('');

    const actionsHTML = actions.map(action => {
        const label = typeof action === 'string' ? action : (action as any).label || String(action);
        return `<button class="span-btn span-btn-secondary">${label}</button>`;
    }).join('');

    return `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
    <style>
        ${getPreviewStyles()}
    </style>
</head>
<body>
    <div class="preview-container">
        <div class="span-table-container">
            <div class="span-table-header">
                <h2 class="span-table-title">${tableTitle}</h2>
                ${actionsHTML ? `<div class="span-table-actions">${actionsHTML}</div>` : ''}
            </div>
            <div class="span-table-wrapper">
                <table class="span-table">
                    <thead><tr>${headersHTML}</tr></thead>
                    <tbody>
                        ${rowsHTML || '<tr><td colspan="' + fields.length + '" class="span-td-empty">No data available</td></tr>'}
                    </tbody>
                </table>
            </div>
        </div>
    </div>
</body>
</html>`;
}

/**
 * Generate HTML for List components
 * Renders items as cards with field-value pairs
 * Each row from schema.rows becomes a card
 */
function generateListHTML(schema: StaticPreviewProps['schema']): string {
    if (!schema) return getEmptyPreviewHTML();

    const listTitle = schema.name?.replace(/([A-Z])/g, ' $1').trim() || 'List';
    const fields = schema.fields || [];
    const rows = schema.rows || [];

    const itemsHTML = rows.map(row => {
        const fieldsHTML = fields.map(f => `
            <div class="span-list-field">
                <span class="span-list-label">${f.label || f.name}:</span>
                <span class="span-list-value">${String(row[f.name] ?? '')}</span>
            </div>
        `).join('');
        return `<div class="span-list-item">${fieldsHTML}</div>`;
    }).join('');

    return `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
    <style>
        ${getPreviewStyles()}
    </style>
</head>
<body>
    <div class="preview-container">
        <div class="span-list-container">
            <h2 class="span-list-title">${listTitle}</h2>
            <div class="span-list">
                ${itemsHTML || '<div class="span-list-empty">No items available</div>'}
            </div>
        </div>
    </div>
</body>
</html>`;
}

/**
 * Generate HTML for Form components
 * The default component type - renders input fields and validation
 */
function generateFormHTML(schema: StaticPreviewProps['schema']): string {
    if (!schema) return getEmptyPreviewHTML();

    const formTitle = schema.name?.replace(/([A-Z])/g, ' $1').trim() || 'Form';
    const fields = schema.fields || [];
    const actions = schema.actions || ['submit'];

    const fieldsHTML = fields.map(field => generateFieldHTML(field)).join('\n');
    const actionsHTML = generateActionsHTML(actions);

    return `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
    <style>
        ${getPreviewStyles()}
    </style>
</head>
<body>
    <div class="preview-container">
        <form class="span-form" onsubmit="return false;">
            <h2 class="span-form-title">${formTitle}</h2>
            ${fieldsHTML}
            <div class="span-form-actions">
                ${actionsHTML}
            </div>
        </form>
    </div>
</body>
</html>`;
}

/**
 * Generate HTML for a single field
 */
function generateFieldHTML(field: NonNullable<StaticPreviewProps['schema']>['fields'][0]): string {
    const { name, label, type, required, placeholder, options } = field;
    const labelText = label || name?.replace(/([A-Z])/g, ' $1').trim() || 'Field';
    const requiredMark = required ? ' *' : '';

    switch (type) {
        case 'textarea':
            return `
            <div class="span-form-group">
                <label class="span-label">${labelText}${requiredMark}</label>
                <textarea class="span-textarea" placeholder="${placeholder || ''}" ${required ? 'required' : ''}></textarea>
            </div>`;

        case 'dropdown':
        case 'select':
            const optionsHTML = (options || []).map(opt => {
                const value = typeof opt === 'string' ? opt : opt.value;
                const optLabel = typeof opt === 'string' ? opt : opt.label;
                return `<option value="${value}">${optLabel}</option>`;
            }).join('');
            return `
            <div class="span-form-group">
                <label class="span-label">${labelText}${requiredMark}</label>
                <select class="span-select" ${required ? 'required' : ''}>
                    <option value="">Select ${labelText}</option>
                    ${optionsHTML}
                </select>
            </div>`;

        case 'checkbox':
            return `
            <div class="span-form-group span-checkbox-group">
                <label class="span-checkbox-label">
                    <input type="checkbox" class="span-checkbox" />
                    <span>${labelText}${requiredMark}</span>
                </label>
            </div>`;

        case 'radio':
            const radioHTML = (options || []).map(opt => {
                const value = typeof opt === 'string' ? opt : opt.value;
                const radioLabel = typeof opt === 'string' ? opt : opt.label;
                return `
                <label class="span-radio-label">
                    <input type="radio" name="${name}" value="${value}" class="span-radio" />
                    <span>${radioLabel}</span>
                </label>`;
            }).join('');
            return `
            <div class="span-form-group">
                <label class="span-label">${labelText}${requiredMark}</label>
                <div class="span-radio-group">${radioHTML}</div>
            </div>`;

        case 'date':
            return `
            <div class="span-form-group">
                <label class="span-label">${labelText}${requiredMark}</label>
                <input type="date" class="span-input" ${required ? 'required' : ''} />
            </div>`;

        case 'email':
            return `
            <div class="span-form-group">
                <label class="span-label">${labelText}${requiredMark}</label>
                <input type="email" class="span-input" placeholder="${placeholder || 'email@example.com'}" ${required ? 'required' : ''} />
            </div>`;

        case 'password':
            return `
            <div class="span-form-group">
                <label class="span-label">${labelText}${requiredMark}</label>
                <input type="password" class="span-input" placeholder="${placeholder || '••••••••'}" ${required ? 'required' : ''} />
            </div>`;

        case 'number':
            return `
            <div class="span-form-group">
                <label class="span-label">${labelText}${requiredMark}</label>
                <input type="number" class="span-input" placeholder="${placeholder || '0'}" ${required ? 'required' : ''} />
            </div>`;

        default:
            return `
            <div class="span-form-group">
                <label class="span-label">${labelText}${requiredMark}</label>
                <input type="text" class="span-input" placeholder="${placeholder || ''}" ${required ? 'required' : ''} />
            </div>`;
    }
}

/**
 * Generate actions HTML
 */
function generateActionsHTML(actions: string[]): string {
    let html = '';

    if (actions.includes('submit')) {
        html += '<button type="submit" class="span-btn span-btn-primary">Submit</button>';
    }
    if (actions.includes('cancel')) {
        html += '<button type="button" class="span-btn span-btn-secondary">Cancel</button>';
    }
    if (actions.includes('reset')) {
        html += '<button type="reset" class="span-btn span-btn-secondary">Reset</button>';
    }

    return html || '<button type="submit" class="span-btn span-btn-primary">Submit</button>';
}

/**
 * Try to extract form info from code and generate preview
 */
function generateHTMLFromCode(code: string): string {
    // Simple extraction - look for form fields in JSX
    const fields: Array<{ label: string; type: string }> = [];

    // Extract input fields from code patterns using exec loop
    const inputPattern = /(?:label|htmlFor)=["']([^"']+)["'][\s\S]*?(?:type=["']([^"']+)["'])?/g;
    let inputMatch;
    while ((inputMatch = inputPattern.exec(code)) !== null) {
        fields.push({
            label: inputMatch[1] || 'Field',
            type: inputMatch[2] || 'text'
        });
    }

    if (fields.length === 0) {
        // Fallback - extract from span-form-group patterns
        const groupPattern = /className="span-label"[^>]*>([^<]+)/g;
        let groupMatch;
        while ((groupMatch = groupPattern.exec(code)) !== null) {
            fields.push({
                label: groupMatch[1].trim(),
                type: 'text'
            });
        }
    }

    if (fields.length === 0) {
        return getEmptyPreviewHTML();
    }

    const fieldsHTML = fields.map(f => `
        <div class="span-form-group">
            <label class="span-label">${f.label}</label>
            <input type="${f.type}" class="span-input" placeholder="Enter ${f.label.toLowerCase()}" />
        </div>
    `).join('');

    return `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <style>${getPreviewStyles()}</style>
</head>
<body>
    <div class="preview-container">
        <form class="span-form" onsubmit="return false;">
            <h2 class="span-form-title">Form Preview</h2>
            ${fieldsHTML}
            <div class="span-form-actions">
                <button type="submit" class="span-btn span-btn-primary">Submit</button>
            </div>
        </form>
    </div>
</body>
</html>`;
}

function getEmptyPreviewHTML(): string {
    return `
<!DOCTYPE html>
<html>
<head><style>${getPreviewStyles()}</style></head>
<body>
    <div class="preview-container">
        <div class="empty-preview">
            <p>No form fields detected</p>
            <p class="hint">Generate code to see preview</p>
        </div>
    </div>
</body>
</html>`;
}

function getPreviewStyles(): string {
    return `
* { box-sizing: border-box; margin: 0; padding: 0; }
body { font-family: 'Inter', system-ui, sans-serif; }
.preview-container {
    padding: 24px;
    min-height: 100vh;
    background: linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%);
}

/* Form Styles */
.span-form {
    max-width: 480px;
    margin: 0 auto;
    background: white;
    padding: 32px;
    border-radius: 16px;
    box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06);
}
.span-form-title {
    font-size: 1.5rem;
    font-weight: 700;
    color: #1e293b;
    margin-bottom: 24px;
    text-align: center;
}
.span-form-group { margin-bottom: 20px; }
.span-label {
    display: block;
    font-size: 0.875rem;
    font-weight: 500;
    color: #374151;
    margin-bottom: 6px;
}
.span-input, .span-textarea, .span-select {
    width: 100%;
    padding: 12px 16px;
    font-size: 1rem;
    color: #1e293b;
    background: #f8fafc;
    border: 2px solid #e2e8f0;
    border-radius: 10px;
    transition: all 0.2s ease;
    outline: none;
}
.span-input:focus, .span-textarea:focus, .span-select:focus {
    border-color: #6366f1;
    background: white;
    box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.1);
}
.span-textarea { min-height: 100px; resize: vertical; }
.span-checkbox-group { display: flex; align-items: center; }
.span-checkbox-label, .span-radio-label {
    display: flex;
    align-items: center;
    gap: 10px;
    cursor: pointer;
    font-size: 0.9375rem;
    color: #374151;
}
.span-checkbox, .span-radio {
    width: 18px;
    height: 18px;
    accent-color: #6366f1;
}
.span-radio-group { display: flex; flex-direction: column; gap: 10px; }
.span-form-actions { display: flex; gap: 12px; margin-top: 28px; }

/* Table Styles */
.span-table-container {
    max-width: 1200px;
    margin: 0 auto;
    background: white;
    padding: 24px;
    border-radius: 16px;
    box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06);
}
.span-table-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 20px;
    padding-bottom: 16px;
    border-bottom: 2px solid #e2e8f0;
}
.span-table-title {
    font-size: 1.5rem;
    font-weight: 700;
    color: #1e293b;
}
.span-table-actions {
    display: flex;
    gap: 8px;
}
.span-table-wrapper {
    overflow-x: auto;
}
.span-table {
    width: 100%;
    border-collapse: collapse;
}
.span-th {
    padding: 12px 16px;
    text-align: left;
    font-size: 0.875rem;
    font-weight: 600;
    color: #374151;
    background: #f8fafc;
    border-bottom: 2px solid #e2e8f0;
}
.span-tr {
    transition: background 0.2s ease;
}
.span-tr:hover {
    background: #f8fafc;
}
.span-td {
    padding: 12px 16px;
    font-size: 0.9375rem;
    color: #1e293b;
    border-bottom: 1px solid #e2e8f0;
}
.span-td-empty {
    padding: 40px;
    text-align: center;
    color: #64748b;
    font-size: 0.9375rem;
}

/* List Styles */
.span-list-container {
    max-width: 800px;
    margin: 0 auto;
    background: white;
    padding: 32px;
    border-radius: 16px;
    box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06);
}
.span-list-title {
    font-size: 1.5rem;
    font-weight: 700;
    color: #1e293b;
    margin-bottom: 24px;
}
.span-list {
    display: flex;
    flex-direction: column;
    gap: 16px;
}
.span-list-item {
    padding: 20px;
    background: #f8fafc;
    border-radius: 12px;
    border: 1px solid #e2e8f0;
    transition: all 0.2s ease;
}
.span-list-item:hover {
    border-color: #cbd5e1;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
}
.span-list-field {
    display: flex;
    gap: 12px;
    margin-bottom: 8px;
}
.span-list-field:last-child {
    margin-bottom: 0;
}
.span-list-label {
    font-size: 0.875rem;
    font-weight: 600;
    color: #64748b;
    min-width: 120px;
}
.span-list-value {
    font-size: 0.9375rem;
    color: #1e293b;
}
.span-list-empty {
    padding: 40px;
    text-align: center;
    color: #64748b;
}

/* Button Styles */
.span-btn {
    padding: 10px 20px;
    font-size: 0.9375rem;
    font-weight: 600;
    border: none;
    border-radius: 10px;
    cursor: pointer;
    transition: all 0.2s ease;
}
.span-btn-primary {
    background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%);
    color: white;
}
.span-btn-primary:hover {
    transform: translateY(-2px);
    box-shadow: 0 8px 20px rgba(99, 102, 241, 0.3);
}
.span-btn-secondary { 
    background: #e2e8f0; 
    color: #475569; 
}
.span-btn-secondary:hover { 
    background: #cbd5e1; 
}

/* Empty State */
.empty-preview {
    text-align: center;
    padding: 60px 20px;
    color: #64748b;
}
.empty-preview .hint { 
    font-size: 0.875rem; 
    margin-top: 8px; 
    opacity: 0.7; 
}
`;
}

export default StaticPreview;
