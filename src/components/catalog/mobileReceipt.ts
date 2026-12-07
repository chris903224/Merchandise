// src/components/catalog/mobileReceipt.ts
// Receipt PDF generator used by MobileOrderDetails.
// Same output as the desktop OrderDetailsPage, plus HTML-escaping of
// user-supplied values (names, emails, item names) before they go into innerHTML.

import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { getCourseLabel } from '../../data/constants';
import { formatDateTime, getOrderDate, getOrderId } from '../../services';
import type { Order } from '../../types';

export interface ReceiptProfile {
  course: string;
  yearLevel: string;
  dateOfBirth: string;
  phone: string;
}

export interface ReceiptData {
  order: Order;
  profile: ReceiptProfile;
  items: Order['items'];
  totalItems: number;
  total: number;
  pickupBuilding: string;
  pickupRoom: string;
  customerName: string;
  studentId: string;
  email: string;
  status: string;
}

const esc = (value: unknown) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

function buildReceiptHtml(data: ReceiptData): string {
  const {
    order,
    profile,
    items,
    totalItems,
    total,
    pickupBuilding,
    pickupRoom,
    customerName,
    studentId,
    email,
    status,
  } = data;

  const rows = items
    .map((it) => {
      const qty = Number(it.qty) || 0;
      const price = Number(it.price) || 0;
      return `
        <tr>
          <td style="text-align:left; padding:3px 0;">
            ${esc(it.name)}${
              it.size
                ? ` <span style="color:#555;">(${esc(it.size)})</span>`
                : ''
            }
          </td>
          <td style="text-align:center; padding:3px 0;">${qty}</td>
          <td style="text-align:right; padding:3px 0;">₱${(
            price * qty
          ).toLocaleString()}</td>
        </tr>`;
    })
    .join('');

  return `
    <div style="text-align:center; margin-bottom:10px;">
      <h2 style="margin:0; font-size:16px; letter-spacing:1.5px;">RECEIPT</h2>
      <p style="margin:4px 0; font-size:11px;">Order #${esc(getOrderId(order))}</p>
      <p style="margin:2px 0; font-size:11px;">${esc(
        formatDateTime(getOrderDate(order))
      )}</p>
      <p style="margin:2px 0; font-size:11px;">Status: ${esc(status)}</p>
    </div>
    <hr style="border:none; border-top:1px dashed #000; margin:8px 0;" />
    <div style="font-size:11px; margin-bottom:6px;">
      <p style="margin:2px 0;"><strong>Customer:</strong> ${esc(customerName)}</p>
      ${studentId ? `<p style="margin:2px 0;">Student ID: ${esc(studentId)}</p>` : ''}
      ${email ? `<p style="margin:2px 0;">Email: ${esc(email)}</p>` : ''}
      ${profile.phone ? `<p style="margin:2px 0;">Phone: ${esc(profile.phone)}</p>` : ''}
      ${
        profile.course
          ? `<p style="margin:2px 0;">Course: ${esc(
              getCourseLabel(profile.course)
            )}</p>`
          : ''
      }
      ${
        profile.yearLevel
          ? `<p style="margin:2px 0;">Year Level: ${esc(profile.yearLevel)}</p>`
          : ''
      }
    </div>
    <hr style="border:none; border-top:1px dashed #000; margin:8px 0;" />
    <table style="width:100%; font-size:11px; border-collapse:collapse;">
      <thead>
        <tr>
          <th style="text-align:left; padding:3px 0; border-bottom:1px solid #000;">Item</th>
          <th style="text-align:center; padding:3px 0; border-bottom:1px solid #000;">Qty</th>
          <th style="text-align:right; padding:3px 0; border-bottom:1px solid #000;">Subtotal</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
    <hr style="border:none; border-top:1px dashed #000; margin:8px 0;" />
    <div style="font-size:11px; margin-bottom:4px;">
      <div style="display:flex; justify-content:space-between;">
        <span>Total Items</span>
        <span>${totalItems}</span>
      </div>
    </div>
    <div style="display:flex; justify-content:space-between; font-size:13px; font-weight:bold; margin-top:6px;">
      <span>TOTAL</span>
      <span>₱${total.toLocaleString()}</span>
    </div>
    <hr style="border:none; border-top:1px dashed #000; margin:8px 0;" />
    <div style="font-size:10px; text-align:center;">
      <p style="margin:4px 0; font-weight:bold;">PICKUP INFORMATION</p>
      <p style="margin:2px 0;">${esc(pickupBuilding)}</p>
      <p style="margin:2px 0;">${esc(pickupRoom)}</p>
      <p style="margin:2px 0;">Mon – Fri · 8:00 AM – 4:00 PM</p>
      <p style="margin:8px 0 4px; font-style:italic;">
        Please present this receipt together with your Student ID.
      </p>
      <p style="margin:4px 0;">Thank you for your order!</p>
    </div>
  `;
}

export async function generateReceiptPdf(data: ReceiptData): Promise<void> {
  const container = document.createElement('div');
  container.style.position = 'fixed';
  container.style.left = '-9999px';
  container.style.top = '0';
  container.style.width = '320px';
  container.style.background = '#ffffff';
  container.style.padding = '16px';
  container.style.fontFamily =
    'Courier New, ui-monospace, SFMono-Regular, Menlo, monospace';
  container.style.color = '#000000';
  container.style.boxSizing = 'border-box';
  container.innerHTML = buildReceiptHtml(data);
  document.body.appendChild(container);

  try {
    const canvas = await html2canvas(container, {
      scale: 2,
      backgroundColor: '#ffffff',
      useCORS: true,
    });

    const pdf = new jsPDF({
      unit: 'px',
      format: [canvas.width, canvas.height],
      orientation: 'portrait',
    });

    pdf.addImage(
      canvas.toDataURL('image/png'),
      'PNG',
      0,
      0,
      canvas.width,
      canvas.height
    );

    pdf.save(`receipt-${getOrderId(data.order)}.pdf`);
  } finally {
    document.body.removeChild(container);
  }
}