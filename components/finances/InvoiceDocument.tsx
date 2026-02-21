import React from "react";
import {
  Page,
  Text,
  View,
  Document,
  StyleSheet,
  Font,
  Image,
} from "@react-pdf/renderer";

// Register fonts if needed. For now, we use standard Helvetica.
const styles = StyleSheet.create({
  page: {
    flexDirection: "column",
    backgroundColor: "#FFFFFF",
    padding: 40,
    fontFamily: "Helvetica",
    fontSize: 10,
    color: "#1a1a1a",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 40,
    borderBottom: "2 solid #e5e5e5",
    paddingBottom: 20,
  },
  headerLeft: {
    flexDirection: "column",
    width: "50%",
  },
  headerRight: {
    flexDirection: "column",
    width: "50%",
    alignItems: "flex-end",
  },
  logo: {
    width: 100,
    height: 100,
    objectFit: "contain",
    marginBottom: 10,
  },
  businessName: {
    fontSize: 20,
    fontWeight: "bold",
    marginBottom: 5,
    color: "#000000",
  },
  title: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#6366f1", // Indigo primary color
    textTransform: "uppercase",
    marginBottom: 10,
    letterSpacing: 2,
  },
  infoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 5,
    width: 200,
  },
  infoLabel: {
    color: "#666666",
    fontWeight: "bold",
  },
  infoValue: {
    fontWeight: "normal",
  },
  addresses: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 30,
  },
  addressBox: {
    width: "45%",
  },
  addressTitle: {
    fontSize: 12,
    color: "#666666",
    fontWeight: "bold",
    marginBottom: 8,
    textTransform: "uppercase",
    borderBottom: "1 solid #e5e5e5",
    paddingBottom: 5,
  },
  table: {
    display: "flex",
    width: "auto",
    borderStyle: "solid",
    borderWidth: 1,
    borderColor: "#e5e5e5",
    borderRightWidth: 0,
    borderBottomWidth: 0,
    marginBottom: 20,
  },
  tableRow: {
    margin: "auto",
    flexDirection: "row",
  },
  tableHeaderRow: {
    backgroundColor: "#f3f4f6",
    fontWeight: "bold",
  },
  tableColDesc: {
    width: "55%",
    borderStyle: "solid",
    borderWidth: 1,
    borderColor: "#e5e5e5",
    borderLeftWidth: 0,
    borderTopWidth: 0,
  },
  tableColQty: {
    width: "15%",
    borderStyle: "solid",
    borderWidth: 1,
    borderColor: "#e5e5e5",
    borderLeftWidth: 0,
    borderTopWidth: 0,
  },
  tableColPrice: {
    width: "15%",
    borderStyle: "solid",
    borderWidth: 1,
    borderColor: "#e5e5e5",
    borderLeftWidth: 0,
    borderTopWidth: 0,
  },
  tableColTotal: {
    width: "15%",
    borderStyle: "solid",
    borderWidth: 1,
    borderColor: "#e5e5e5",
    borderLeftWidth: 0,
    borderTopWidth: 0,
  },
  tableCell: {
    margin: 5,
    fontSize: 9,
  },
  totals: {
    flexDirection: "column",
    alignItems: "flex-end",
    marginTop: 10,
  },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    width: 200,
    marginBottom: 5,
    paddingVertical: 2,
  },
  totalLabel: {
    color: "#666666",
  },
  totalValue: {
    fontWeight: "bold",
  },
  grandTotalRow: {
    borderTop: "2 solid #6366f1",
    paddingTop: 8,
    marginTop: 5,
  },
  grandTotalLabel: {
    fontSize: 12,
    fontWeight: "bold",
    color: "#000000",
  },
  grandTotalValue: {
    fontSize: 12,
    fontWeight: "bold",
    color: "#6366f1",
  },
  notes: {
    marginTop: 40,
    paddingTop: 10,
    borderTop: "1 solid #e5e5e5",
  },
  notesTitle: {
    fontSize: 10,
    fontWeight: "bold",
    color: "#666666",
    marginBottom: 5,
  },
  notesText: {
    color: "#444444",
    lineHeight: 1.4,
  },
  footer: {
    position: "absolute",
    bottom: 30,
    left: 40,
    right: 40,
    textAlign: "center",
    color: "#9ca3af",
    fontSize: 8,
    borderTop: "1 solid #e5e5e5",
    paddingTop: 10,
  },
});

interface InvoiceProps {
  invoice: any;
  profile: any;
}

const formatDate = (dateString: string) => {
  if (!dateString) return "";
  const date = new Date(dateString);
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
};

const formatCurrency = (amount: string | number, currency: string = "USD") => {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currency,
  }).format(Number(amount));
};

const InvoiceDocument: React.FC<InvoiceProps> = ({ invoice, profile }) => {
  const { contact, line_items } = invoice;

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        {/* Header Phase */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            {profile?.logo_url && (
              <Image src={profile.logo_url} style={styles.logo} />
            )}
            <Text style={styles.businessName}>
              {profile?.business_name || "My Business"}
            </Text>
            <Text>{profile?.address_line1}</Text>
            <Text>
              {[profile?.city, profile?.state, profile?.postal_code]
                .filter(Boolean)
                .join(", ")}
            </Text>
            <Text>{profile?.country}</Text>
            {profile?.tax_id && (
              <Text style={{ marginTop: 5 }}>Tax ID: {profile.tax_id}</Text>
            )}
          </View>

          <View style={styles.headerRight}>
            <Text style={styles.title}>INVOICE</Text>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Invoice #:</Text>
              <Text style={styles.infoValue}>{invoice.invoice_number}</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Date:</Text>
              <Text style={styles.infoValue}>
                {formatDate(invoice.issue_date)}
              </Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Due Date:</Text>
              <Text style={styles.infoValue}>
                {formatDate(invoice.due_date)}
              </Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Status:</Text>
              <Text style={{ ...styles.infoValue, textTransform: "uppercase" }}>
                {invoice.status}
              </Text>
            </View>
          </View>
        </View>

        {/* Addresses Phase */}
        <View style={styles.addresses}>
          <View style={styles.addressBox}>
            <Text style={styles.addressTitle}>Bill To</Text>
            {contact ? (
              <>
                <Text style={{ fontWeight: "bold", marginBottom: 2 }}>
                  {[contact.first_name, contact.last_name]
                    .filter(Boolean)
                    .join(" ")}
                </Text>
                {contact.company && (
                  <Text style={{ marginBottom: 2 }}>{contact.company}</Text>
                )}
                {contact.address && <Text>{contact.address}</Text>}
                {contact.city && (
                  <Text>
                    {[contact.city, contact.state, contact.postal_code]
                      .filter(Boolean)
                      .join(", ")}
                  </Text>
                )}
                {contact.country && <Text>{contact.country}</Text>}
                {contact.email && (
                  <Text style={{ marginTop: 2, color: "#666" }}>
                    {contact.email}
                  </Text>
                )}
              </>
            ) : (
              <Text>No contact selected</Text>
            )}
          </View>
        </View>

        {/* Line Items Table */}
        <View style={styles.table}>
          <View style={[styles.tableRow, styles.tableHeaderRow]}>
            <View style={styles.tableColDesc}>
              <Text style={styles.tableCell}>Description</Text>
            </View>
            <View style={styles.tableColQty}>
              <Text style={styles.tableCell}>Qty</Text>
            </View>
            <View style={styles.tableColPrice}>
              <Text style={styles.tableCell}>Price</Text>
            </View>
            <View style={styles.tableColTotal}>
              <Text style={styles.tableCell}>Amount</Text>
            </View>
          </View>

          {line_items?.map((item: any, i: number) => (
            <View style={styles.tableRow} key={i}>
              <View style={styles.tableColDesc}>
                <Text style={styles.tableCell}>{item.description}</Text>
              </View>
              <View style={styles.tableColQty}>
                <Text style={styles.tableCell}>{item.quantity}</Text>
              </View>
              <View style={styles.tableColPrice}>
                <Text style={styles.tableCell}>
                  {formatCurrency(item.unit_price, invoice.currency)}
                </Text>
              </View>
              <View style={styles.tableColTotal}>
                <Text style={styles.tableCell}>
                  {formatCurrency(item.amount, invoice.currency)}
                </Text>
              </View>
            </View>
          ))}
        </View>

        {/* Totals */}
        <View style={styles.totals}>
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Subtotal:</Text>
            <Text style={styles.totalValue}>
              {formatCurrency(invoice.subtotal, invoice.currency)}
            </Text>
          </View>

          {Number(invoice.discount_amount) > 0 && (
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>
                Discount{" "}
                {invoice.discount_type === "percent"
                  ? `(${invoice.discount_value}%)`
                  : ""}
                :
              </Text>
              <Text style={styles.totalValue}>
                -{formatCurrency(invoice.discount_amount, invoice.currency)}
              </Text>
            </View>
          )}

          {Number(invoice.tax_amount) > 0 && (
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Tax ({invoice.tax_rate}%):</Text>
              <Text style={styles.totalValue}>
                {formatCurrency(invoice.tax_amount, invoice.currency)}
              </Text>
            </View>
          )}

          <View style={[styles.totalRow, styles.grandTotalRow]}>
            <Text style={styles.grandTotalLabel}>Total:</Text>
            <Text style={styles.grandTotalValue}>
              {formatCurrency(invoice.total, invoice.currency)}
            </Text>
          </View>

          {Number(invoice.amount_paid) > 0 && (
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Amount Paid:</Text>
              <Text style={styles.totalValue}>
                -{formatCurrency(invoice.amount_paid, invoice.currency)}
              </Text>
            </View>
          )}

          {Number(invoice.amount_paid) > 0 && (
            <View style={styles.totalRow}>
              <Text
                style={[
                  styles.totalLabel,
                  { color: "#000", fontWeight: "bold" },
                ]}
              >
                Amount Due:
              </Text>
              <Text style={[styles.totalValue, { color: "#000" }]}>
                {formatCurrency(invoice.amount_due, invoice.currency)}
              </Text>
            </View>
          )}
        </View>

        {/* Notes and Payment Terms */}
        <View style={styles.notes}>
          {invoice.notes && (
            <View style={{ marginBottom: 15 }}>
              <Text style={styles.notesTitle}>NOTES</Text>
              <Text style={styles.notesText}>{invoice.notes}</Text>
            </View>
          )}

          {profile?.bank_details && (
            <View>
              <Text style={styles.notesTitle}>PAYMENT DETAILS</Text>
              <Text style={styles.notesText}>{profile.bank_details}</Text>
            </View>
          )}
        </View>

        {/* Footer */}
        {profile?.footer_text && (
          <Text style={styles.footer} fixed>
            {profile.footer_text}
          </Text>
        )}
      </Page>
    </Document>
  );
};

export default InvoiceDocument;
