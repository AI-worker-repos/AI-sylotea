import { NextResponse } from "next/server";
import { sendEmail } from "@/modules/communications/email";
import { emailjsServiceId, emailjsPublicKey, emailjsPrivateKey, emailjsContactTemplateId } from "@/shared/config/env.server";

interface ContactBody {
  contact_name: string;
  contact_email: string;
  contact_subject: string;
  contact_message: string;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as ContactBody;
    const { contact_name, contact_email, contact_subject, contact_message } = body;

    if (!contact_name || !contact_email || !contact_subject || !contact_message) {
      return NextResponse.json({ error: "All fields are required." }, { status: 400 });
    }

    const serviceId = emailjsServiceId();
    const templateId = emailjsContactTemplateId();
    const publicKey = emailjsPublicKey();
    const privateKey = emailjsPrivateKey();

    if (!serviceId || !templateId || !publicKey || !privateKey) {
      return NextResponse.json(
        { error: "Email service not configured. Set EMAILJS_* environment variables in .env.local." },
        { status: 503 }
      );
    }

    await sendEmail(serviceId, templateId, publicKey, privateKey, {
      contact_name,
      contact_email,
      contact_subject,
      contact_message,
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unexpected error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
