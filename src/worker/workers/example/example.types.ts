export enum ExampleWorkerJob {
    SendExampleEmail = "send-example-email",
    SendAnotherEmail = "send-another-email",
}

export type ExampleJobPayloads = {
    [ExampleWorkerJob.SendExampleEmail]: {
        to: string;
        subject: string;
        body: string;
    };
    [ExampleWorkerJob.SendAnotherEmail]: {
        to: string;
        another: string;
    };
};
