import csv
import io
from typing import List
from sqlalchemy.orm import Session
from .models import Event

def generate_events_csv(events: List[Event]) -> str:
    """Generates CSV string of event history."""
    output = io.StringIO()
    writer = csv.writer(output)
    
    # Write header
    writer.writerow([
        "Event ID", "Timestamp (UTC)", "Bed ID", "Patient ID", "Alert Type",
        "Severity", "Description", "Confidence", "Acknowledged", "Acknowledged By", "Acknowledged At"
    ])
    
    for e in events:
        ack_by = e.acknowledgement.acknowledged_by if e.acknowledgement else ""
        ack_at = e.acknowledgement.acknowledged_at.isoformat() if e.acknowledgement else ""
        writer.writerow([
            e.id,
            e.timestamp.isoformat(),
            e.bed_id,
            e.patient_id,
            e.type,
            e.severity,
            e.description,
            e.confidence,
            e.acknowledged,
            ack_by,
            ack_at
        ])
        
    return output.getvalue()

def generate_events_html_pdf(events: List[Event]) -> str:
    """
    Generates a clean HTML summary report of patient safety monitoring events
    that can be viewed or printed as PDF by the browser/nurse.
    """
    rows_html = ""
    for e in events:
        sev_color = "#e53e3e" if e.severity in ["CRITICAL", "HIGH"] else "#dd6b20" if e.severity == "MEDIUM" else "#319795"
        rows_html += f"""
        <tr>
            <td style="padding: 10px; border-bottom: 1px solid #e2e8f0;">{e.id}</td>
            <td style="padding: 10px; border-bottom: 1px solid #e2e8f0;">{e.timestamp.strftime('%Y-%m-%d %H:%M:%S')}</td>
            <td style="padding: 10px; border-bottom: 1px solid #e2e8f0;"><strong>{e.bed_id}</strong> ({e.patient_id})</td>
            <td style="padding: 10px; border-bottom: 1px solid #e2e8f0;"><span style="background:{sev_color}; color:#fff; padding:3px 8px; border-radius:4px; font-weight:bold;">{e.severity}</span></td>
            <td style="padding: 10px; border-bottom: 1px solid #e2e8f0;">{e.type}</td>
            <td style="padding: 10px; border-bottom: 1px solid #e2e8f0;">{e.description}</td>
            <td style="padding: 10px; border-bottom: 1px solid #e2e8f0;">{'Yes' if e.acknowledged else 'No'}</td>
        </tr>
        """

    html = f"""
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="utf-8"/>
        <title>Hospital Patient Safety Monitoring Audit Report</title>
        <style>
            body {{ font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; margin: 30px; color: #2d3748; }}
            h1 {{ color: #1a202c; border-bottom: 2px solid #3182ce; padding-bottom: 10px; }}
            table {{ width: 100%; border-collapse: collapse; margin-top: 20px; }}
            th {{ background-color: #ebf8ff; color: #2b6cb0; text-align: left; padding: 12px 10px; border-bottom: 2px solid #cbd5e0; }}
            .meta-bar {{ background: #f7fafc; padding: 15px; border-radius: 8px; margin-bottom: 20px; font-size: 14px; }}
        </style>
    </head>
    <body>
        <h1>🏥 Patient Safety & Incident Monitoring Report</h1>
        <div class="meta-bar">
            <strong>Hospital Unit:</strong> ICU / HDU Telemetry Division <br/>
            <strong>Bed ID:</strong> Bed-01 | <strong>Patient ID:</strong> PT-9042 <br/>
            <strong>Total Logged Incidents:</strong> {len(events)} <br/>
            <strong>Generated Date:</strong> {events[0].timestamp.strftime('%Y-%m-%d %H:%M:%S') if events else 'N/A'}
        </div>
        <table>
            <thead>
                <tr>
                    <th>ID</th>
                    <th>Timestamp</th>
                    <th>Bed / Patient</th>
                    <th>Severity</th>
                    <th>Alert Type</th>
                    <th>Description</th>
                    <th>Ack</th>
                </tr>
            </thead>
            <tbody>
                {rows_html}
            </tbody>
        </table>
        <script>
            // Automatically prompt print dialog when opened
            window.onload = function() {{ window.print(); }}
        </script>
    </body>
    </html>
    """
    return html
