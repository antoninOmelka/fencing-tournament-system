import { NextRequest, NextResponse } from "next/server";
import {
  formatValidationIssues,
  participantsListSchema,
} from "@/app/lib/apiSchemas";
import {
  readParticipants,
  writeParticipants,
} from "@/app/server/repositories/participants";

export async function GET(): Promise<NextResponse> {
  try {
    return NextResponse.json(readParticipants(), { status: 200 });
  } catch (error) {
    console.error(`Failed to read participants: ${error}`);
    return NextResponse.json(
      { error: `Failed to read participants: ${error}` },
      { status: 500 },
    );
  }
}

// Whole-list replace. The browser keeps the working copy and uploads it
// after an offline edit, so a single participant route cannot express a delete.
export async function PUT(request: NextRequest): Promise<NextResponse> {
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = participantsListSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: `Invalid participants data: ${formatValidationIssues(parsed.error)}`,
      },
      { status: 400 },
    );
  }

  try {
    writeParticipants(parsed.data);
    return NextResponse.json(
      { message: "Participants saved" },
      { status: 200 },
    );
  } catch (error) {
    console.error(`Failed to write participants: ${error}`);
    return NextResponse.json(
      { error: `Failed to write participants: ${error}` },
      { status: 500 },
    );
  }
}
