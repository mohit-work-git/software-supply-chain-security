import assert from "node:assert/strict";
import test from "node:test";
import type { Request, Response } from "express";
import { UnauthorizedError } from "../../../src/errors/app-error.js";
import type { RescanJob } from "../../../src/jobs/rescan-job.js";
import { JobController } from "../../../src/modules/jobs/job-controller.js";

const cronSecret = "test-cron-secret";

test("rescans active projects when the cron secret matches", async () => {
  let scanCount = 0;
  const rescanJob = {
    run: async () => {
      scanCount += 1;
    },
  } as unknown as RescanJob;
  const controller = new JobController(rescanJob, cronSecret);
  let responseBody: unknown;

  await controller.rescan(
    { header: () => `Bearer ${cronSecret}` } as unknown as Request,
    {
      json: (body: unknown) => {
        responseBody = body;
      },
    } as unknown as Response,
  );

  assert.equal(scanCount, 1);
  assert.deepEqual(responseBody, { status: "ok" });
});

test("does not rescan when the cron secret is missing", async () => {
  let scanCount = 0;
  const rescanJob = {
    run: async () => {
      scanCount += 1;
    },
  } as unknown as RescanJob;
  const controller = new JobController(rescanJob, cronSecret);

  await assert.rejects(
    () =>
      controller.rescan(
        { header: () => undefined } as unknown as Request,
        { json: () => undefined } as unknown as Response,
      ),
    UnauthorizedError,
  );
  assert.equal(scanCount, 0);
});
