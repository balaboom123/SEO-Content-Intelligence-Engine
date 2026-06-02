import { google } from "googleapis";
import type {
  ClusterEntity,
  Entity,
  EntityCluster,
  Search,
  SerpResult,
} from "@/types";

function getAuth() {
  return new google.auth.GoogleAuth({
    credentials: {
      client_email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL!,
      private_key: process.env.GOOGLE_PRIVATE_KEY!.replace(/\\n/g, "\n"),
    },
    scopes: [
      "https://www.googleapis.com/auth/spreadsheets",
      "https://www.googleapis.com/auth/drive",
    ],
  });
}

export async function exportToGoogleSheet(
  search: Search,
  serpResults: SerpResult[],
  entities: Entity[],
  clusters: EntityCluster[],
  shareWithEmail: string
): Promise<string> {
  const auth = getAuth();
  const sheets = google.sheets({ version: "v4", auth });
  const drive = google.drive({ version: "v3", auth });

  const spreadsheet = await sheets.spreadsheets.create({
    requestBody: {
      properties: {
        title: `SEO Analysis: ${search.keyword} — ${new Date(search.created_at).toLocaleDateString("zh-TW")}`,
      },
      sheets: [
        { properties: { title: "SERP Results" } },
        { properties: { title: "Entity Details" } },
        { properties: { title: "Topic Clusters" } },
      ],
    },
  });

  const spreadsheetId = spreadsheet.data.spreadsheetId!;

  const serpRows: (string | number)[][] = [
    ["Rank", "Title", "URL", "Snippet", "Entity Count"],
    ...serpResults.map((r) => [r.rank, r.title, r.url, r.snippet, r.entity_count]),
  ];

  const entityRows: (string | number)[][] = [
    ["Article Rank", "Entity Name", "Entity Type", "Count"],
    ...entities.map((e) => {
      const result = serpResults.find((r) => r.id === e.serp_result_id);
      return [result?.rank ?? 0, e.name, e.entity_type, e.count];
    }),
  ];

  const clusterRows: (string | number)[][] = [
    ["Cluster Name", "Description", "Member Entities"],
    ...clusters.map((c) => [
      c.cluster_name,
      c.description ?? "",
      Array.isArray(c.entities)
        ? c.entities.map((e: ClusterEntity) => e.name).join(", ")
        : "",
    ]),
  ];

  await sheets.spreadsheets.values.batchUpdate({
    spreadsheetId,
    requestBody: {
      valueInputOption: "RAW",
      data: [
        { range: "SERP Results!A1", values: serpRows },
        { range: "Entity Details!A1", values: entityRows },
        { range: "Topic Clusters!A1", values: clusterRows },
      ],
    },
  });

  await drive.permissions.create({
    fileId: spreadsheetId,
    requestBody: {
      role: "writer",
      type: "user",
      emailAddress: shareWithEmail,
    },
  });

  return `https://docs.google.com/spreadsheets/d/${spreadsheetId}`;
}
