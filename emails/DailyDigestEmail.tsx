import * as React from "react";
import {
  Html,
  Body,
  Head,
  Heading,
  Hr,
  Container,
  Preview,
  Section,
  Text,
} from "@react-email/components";

interface DailyDigestEmailProps {
  userName: string;
  newTasks: number;
  newEmails: number;
  collectedRevenue: number;
  date: string;
}

export const DailyDigestEmail = ({
  userName,
  newTasks,
  newEmails,
  collectedRevenue,
  date,
}: DailyDigestEmailProps) => {
  return (
    <Html>
      <Head />
      <Preview>Your Daily Apex OS Digest for {date}</Preview>
      <Body style={main}>
        <Container style={container}>
          <Heading style={h1}>Daily Digest</Heading>
          <Text style={text}>Hi {userName},</Text>
          <Text style={text}>
            Here is a summary of your Apex OS activity from the last 24 hours.
          </Text>

          <Section style={metricsContainer}>
            <div style={metricBox}>
              <Text style={metricValue}>{newTasks}</Text>
              <Text style={metricLabel}>Tasks Completed</Text>
            </div>
            <div style={metricBox}>
              <Text style={metricValue}>{newEmails}</Text>
              <Text style={metricLabel}>New Unread Emails</Text>
            </div>
            <div style={metricBox}>
              <Text style={metricValue}>${collectedRevenue.toFixed(2)}</Text>
              <Text style={metricLabel}>Revenue Collected</Text>
            </div>
          </Section>

          <Hr style={hr} />
          <Text style={footer}>
            Powered by Apex OS. You can toggle email digests off in your
            Dashboard Settings.
          </Text>
        </Container>
      </Body>
    </Html>
  );
};

export default DailyDigestEmail;

// Styles
const main = {
  backgroundColor: "#f6f9fc",
  fontFamily:
    '-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"Helvetica Neue",Ubuntu,sans-serif',
};

const container = {
  backgroundColor: "#ffffff",
  margin: "0 auto",
  padding: "20px 0 48px",
  marginBottom: "64px",
  borderRadius: "8px",
  border: "1px solid #e6ebf1",
  maxWidth: "600px",
};

const h1 = {
  color: "#333",
  fontSize: "24px",
  fontWeight: "normal",
  textAlign: "center" as const,
  margin: "30px 0",
  padding: "0",
};

const text = {
  color: "#333",
  fontSize: "16px",
  lineHeight: "26px",
  padding: "0 48px",
};

const metricsContainer = {
  padding: "24px 48px",
  textAlign: "center" as const,
};

const metricBox = {
  display: "inline-block",
  width: "30%",
  textAlign: "center" as const,
  padding: "12px",
  backgroundColor: "#f8fafc",
  borderRadius: "8px",
  margin: "0 1%",
};

const metricValue = {
  fontSize: "24px",
  fontWeight: "bold",
  color: "#4f46e5",
  margin: "0 0 4px",
};

const metricLabel = {
  fontSize: "12px",
  color: "#64748b",
  margin: "0",
  textTransform: "uppercase" as const,
};

const hr = {
  borderColor: "#e6ebf1",
  margin: "20px 0",
};

const footer = {
  color: "#8898aa",
  fontSize: "12px",
  lineHeight: "16px",
  padding: "0 48px",
};
