import React from "react";
import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
  Image,
  Font,
} from "@react-pdf/renderer";

// Register fonts if needed (we'll stick to standard Helvetica for simplicity to avoid network hangs in edge)

const styles = StyleSheet.create({
  page: { padding: 40, fontFamily: "Helvetica", fontSize: 11, color: "#333" },
  header: {
    marginBottom: 30,
    paddingBottom: 15,
    borderBottom: "1 solid #eaeaea",
  },
  title: { fontSize: 24, fontWeight: "bold", marginBottom: 5, color: "#111" },
  subtitle: { fontSize: 14, color: "#666" },
  meta: {
    marginTop: 15,
    display: "flex",
    flexDirection: "row",
    justifyContent: "space-between",
  },
  metaText: { color: "#666", fontSize: 10 },

  // Block Styles
  block: { marginBottom: 15 },
  h1: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 10,
    marginTop: 10,
    color: "#111",
  },
  h2: {
    fontSize: 16,
    fontWeight: "bold",
    marginBottom: 8,
    marginTop: 8,
    color: "#222",
  },
  h3: {
    fontSize: 14,
    fontWeight: "bold",
    marginBottom: 6,
    marginTop: 6,
    color: "#333",
  },
  paragraph: { lineHeight: 1.5, marginBottom: 8 },
  divider: { borderBottom: "1 solid #eaeaea", marginVertical: 15 },

  // Pricing Table
  table: {
    display: "flex",
    flexDirection: "column",
    marginTop: 10,
    marginBottom: 10,
  },
  tableRow: {
    flexDirection: "row",
    borderBottom: "1 solid #eaeaea",
    paddingVertical: 8,
  },
  tableHeader: { fontWeight: "bold", color: "#111" },
  colMain: { flex: 1 },
  colPrice: { width: 80, textAlign: "right" },
  totalRow: {
    flexDirection: "row",
    paddingTop: 12,
    marginTop: 4,
    justifyContent: "flex-end",
  },
  totalLabel: { fontWeight: "bold", marginRight: 20 },
  totalValue: { fontWeight: "bold", width: 80, textAlign: "right" },

  // Signature
  signatureBox: {
    marginTop: 40,
    borderTop: "1 solid #111",
    width: 200,
    paddingTop: 10,
  },
  signatureImage: {
    width: 180,
    height: 60,
    marginBottom: 10,
    objectFit: "contain",
  },
});

const stripHtml = (html: string) => {
  return html.replace(/<[^>]*>?/gm, "");
};

export default function ProposalDocument({
  proposal,
  profile,
}: {
  proposal: any;
  profile?: any;
}) {
  return (
    <Document>
      <Page size="A4" style={styles.page}>
        {/* Global Header from profile or proposal */}
        <View style={styles.header}>
          <Text style={styles.title}>{proposal.title}</Text>
          <View style={styles.meta}>
            <View>
              <Text style={styles.metaText}>
                Prepared By: {profile?.company_name || "Apex OS User"}
              </Text>
              <Text style={styles.metaText}>
                For:{" "}
                {proposal.contacts?.company ||
                  `${proposal.contacts?.first_name} ${proposal.contacts?.last_name}`}
              </Text>
            </View>
            <View>
              <Text style={styles.metaText}>
                Date: {new Date(proposal.created_at).toLocaleDateString()}
              </Text>
              <Text style={styles.metaText}>
                Ref: {proposal.id.split("-")[0].toUpperCase()}
              </Text>
            </View>
          </View>
        </View>

        {/* Blocks */}
        {proposal.content?.map((block: any, index: number) => {
          switch (block.type) {
            case "heading":
              const hStyle =
                block.data.level === 1
                  ? styles.h1
                  : block.data.level === 2
                    ? styles.h2
                    : styles.h3;
              return (
                <View key={index} style={styles.block}>
                  <Text style={hStyle}>{block.data.text}</Text>
                </View>
              );

            case "text":
              return (
                <View key={index} style={styles.block}>
                  <Text style={styles.paragraph}>
                    {stripHtml(block.data.content || "")}
                  </Text>
                </View>
              );

            case "divider":
              return <View key={index} style={styles.divider} />;

            case "pricing":
              return (
                <View key={index} style={[styles.block, styles.table]}>
                  <View style={[styles.tableRow, styles.tableHeader]}>
                    <Text style={styles.colMain}>Item</Text>
                    <Text style={styles.colPrice}>
                      Amount ({block.data.currency || "USD"})
                    </Text>
                  </View>
                  {block.data.items?.map((item: any, i: number) => (
                    <View key={i} style={styles.tableRow}>
                      <View style={styles.colMain}>
                        <Text style={{ fontWeight: "bold", marginBottom: 2 }}>
                          {item.name}
                        </Text>
                        <Text style={{ color: "#666", fontSize: 9 }}>
                          {item.description}
                        </Text>
                      </View>
                      <Text style={styles.colPrice}>
                        {Number(item.price).toLocaleString()}
                      </Text>
                    </View>
                  ))}
                  <View style={styles.totalRow}>
                    <Text style={styles.totalLabel}>Total</Text>
                    <Text style={styles.totalValue}>
                      {Number(block.data.total).toLocaleString()}
                    </Text>
                  </View>
                </View>
              );

            case "scope":
              return (
                <View key={index} style={styles.block}>
                  {block.data.items?.map((item: any, i: number) => (
                    <Text key={i} style={styles.paragraph}>
                      • {item.title}: {item.description}
                    </Text>
                  ))}
                </View>
              );

            case "timeline":
              return (
                <View key={index} style={styles.block}>
                  {block.data.phases?.map((phase: any, i: number) => (
                    <View key={i} style={{ marginBottom: 10 }}>
                      <Text style={{ fontWeight: "bold" }}>
                        {i + 1}. {phase.name} ({phase.duration})
                      </Text>
                      {phase.tasks?.join(", ") && (
                        <Text
                          style={{ color: "#666", fontSize: 10, marginTop: 2 }}
                        >
                          Tasks: {phase.tasks.join(", ")}
                        </Text>
                      )}
                    </View>
                  ))}
                </View>
              );

            case "signature":
              return (
                <View key={index} style={{ marginTop: 40 }} wrap={false}>
                  {proposal.signature_data ? (
                    <Image
                      src={proposal.signature_data}
                      style={styles.signatureImage}
                    />
                  ) : null}
                  <View style={styles.signatureBox}>
                    <Text style={{ fontWeight: "bold" }}>
                      {block.data.label || "Signature"}
                    </Text>
                    {proposal.signed_at ? (
                      <Text
                        style={{ fontSize: 9, color: "#666", marginTop: 4 }}
                      >
                        Signed electronically on{" "}
                        {new Date(proposal.signed_at).toLocaleString()}
                        {"\n"}IP: {proposal.signature_ip}
                      </Text>
                    ) : (
                      <Text
                        style={{ fontSize: 9, color: "#666", marginTop: 4 }}
                      >
                        (Awaiting Signature)
                      </Text>
                    )}
                  </View>
                </View>
              );

            default:
              return null;
          }
        })}
      </Page>
    </Document>
  );
}
