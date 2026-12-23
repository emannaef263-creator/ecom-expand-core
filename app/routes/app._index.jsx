import { useRouteError } from "react-router";
import { boundary } from "@shopify/shopify-app-react-router/server";
import { useState } from "react";
import { useFetcher } from "react-router";
import { authenticate } from "../shopify.server";

export const loader = async ({ request }) => {
  await authenticate.admin(request);
  return null;
};

export const action = async ({ request }) => {
  try {
    const { admin } = await authenticate.admin(request);
    const formData = await request.formData();
    const title = formData.get("title") || "Smart Watch Pro";
    const features = formData.get("features") || "";
    const language = formData.get("language") || "Arabic";
    const aiResponse = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: "Bearer " + process.env.GROQ_API_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "llama-3.3-70b-versatile",
        messages: [{ role: "user", content: "Return ONLY valid JSON with keys descriptionHtml, seoTitle, tags (array), suggestedPrice (string) in " + language + " for product: " + title + ". Features: " + features }],
        response_format: { type: "json_object" }
      })
    });
    const aiData = await aiResponse.json();
    const rawText = aiData.choices && aiData.choices[0] && aiData.choices[0].message ? aiData.choices[0].message.content : "{}";
    const parsed = JSON.parse(rawText);
    await admin.graphql("#graphql\n mutation createAIProduct($product: ProductCreateInput!) { productCreate(product: $product) { product { id } } }", {
      variables: { product: { title, descriptionHtml: parsed.descriptionHtml || "", tags: parsed.tags || [], seo: { title: parsed.seoTitle || title } } }
    });
    return { aiResult: parsed };
  } catch (err) {
    if (err instanceof Response) throw err;
    return { error: String(err.message || err) };
  }
};

export default function Index() {
  const fetcher = useFetcher();
  const [title, setTitle] = useState("Smart Watch Pro");
  const [features, setFeatures] = useState("Waterproof, Heart rate monitor, 7-day battery");
  const [language, setLanguage] = useState("Arabic");
  const loading = fetcher.state !== "idle";
  const data = fetcher.data || {};
  return (
    <div style={{ padding: "24px", maxWidth: "700px", margin: "0 auto", fontFamily: "sans-serif" }}>
      <h2 style={{ marginBottom: "16px" }}>AI_Product_Suite (Pro Active)</h2>
      <fetcher.Form method="post">
        <label style={{ display: "block", marginBottom: "6px", fontWeight: "600" }}>Product Name</label>
        <input name="title" value={title} onChange={(e) => setTitle(e.target.value)} style={{ width: "100%", padding: "10px", marginBottom: "16px", border: "1px solid #ccc", borderRadius: "6px" }} />
        <label style={{ display: "block", marginBottom: "6px", fontWeight: "600" }}>Key Features</label>
        <input name="features" value={features} onChange={(e) => setFeatures(e.target.value)} style={{ width: "100%", padding: "10px", marginBottom: "16px", border: "1px solid #ccc", borderRadius: "6px" }} />
        <label style={{ display: "block", marginBottom: "6px", fontWeight: "600" }}>Language</label>
        <select name="language" value={language} onChange={(e) => setLanguage(e.target.value)} style={{ width: "100%", padding: "10px", marginBottom: "20px", border: "1px solid #ccc", borderRadius: "6px" }}>
          <option value="Arabic">Arabic</option>
          <option value="English">English</option>
          <option value="French">French</option>
          <option value="Spanish">Spanish</option>
        </select>
        <button type="submit" disabled={loading} style={{ background: "#000", color: "#fff", padding: "12px 24px", border: "none", borderRadius: "8px", cursor: "pointer", fontWeight: "600" }}>
          {loading ? "Generating CI..." : "Generate Full Product (Description + SEO + Tags + Price)"}
        </button>
      </fetcher.Form>
      {data.error && (<p style={{ color: "red", marginTop: "16px" }}>{data.error}</p>)}
      {data.aiResult && (
        <div style={{ marginTop: "24px", padding: "20px", background: "#f9fafb", borderRadius: "10px", border: "1px solid #e5e7eb" }}>
          <h3>GENERATED AI SUITE</h3>
          <p><strong>SEO Title:</strong> {data.aiResult.seoTitle}</p>
          <p><strong>Suggested Price:</strong> {data.aiResult.suggestedPrice}</p>
          <p><strong>Tags:</strong> {Array.isArray(data.aiResult.tags) ? data.aiResult.tags.join(", ") : data.aiResult.tags}</p>
          <div dangerouslySetInnerHTML={{ __html: data.aiResult.descriptionHtml }} />
        </div>
      )}
    </div>
  );
}


export function ErrorBoundary() { return boundary.error(useRouteError()); }
export const headers = (headersArgs) => boundary.headers(headersArgs);
