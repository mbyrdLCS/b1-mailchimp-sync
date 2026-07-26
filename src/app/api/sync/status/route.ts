export const dynamic = "force-dynamic";

export async function GET() {
  return Response.json({
    ok: true,
    service: "b1-mailchimp-sync",
    env: {
      b1: !!process.env.B1_API_KEY,
      churchId: !!process.env.B1_CHURCH_ID,
      mailchimp: !!process.env.MAILCHIMP_API_KEY,
      audience: !!process.env.MAILCHIMP_AUDIENCE_ID,
      server: !!process.env.MAILCHIMP_SERVER_PREFIX,
    },
  });
}
