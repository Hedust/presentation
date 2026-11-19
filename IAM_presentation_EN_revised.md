# AWS IAM: managing users and access

English speaker script. Estimated speaking time: 5–6 minutes at a steady pace, with short pauses. The example is an explanation, not a recorded or tested live demonstration.

## Slide 1: AWS IAM

### On the slide

Identity and Access Management

### Speaker notes

Today I'm going to talk about Identity and Access Management, or IAM.

I'll focus on AWS IAM and explain how it helps us manage who can access our cloud resources and what they can do.

## Slide 2: What is IAM?

### On the slide

- Authentication: who are you?
- Authorization: what can you do?

### Speaker notes

IAM helps us control access to AWS resources, such as servers and stored files.

It involves two different questions.

The first is: who are you? Checking your identity is called authentication.

The second is: what are you allowed to do? This is called authorization.

For example, signing in to AWS does not automatically mean that you can delete a server. You also need permission to do that.

## Slide 3: Why do we need IAM?

### On the slide

- Give people access to the resources they need
- Control what applications can do
- Reduce the risk of unwanted changes

### Speaker notes

Imagine a team working in the same AWS account.

A developer may need to work with an application. Another person may only need to read reports. The application itself may need to access stored files.

These tasks need different permissions. Giving everyone full access would also allow them to change or delete resources they do not need for their work.

IAM lets us define access for each task. This brings us to an important idea: least privilege. It means giving only the permissions needed to do the job.

## Slide 4: Users, groups and roles

### On the slide

| Identity | Purpose |
| --- | --- |
| IAM user | An identity with its own credentials |
| IAM user group | Permissions shared by a set of IAM users |
| IAM role | Permissions used through temporary credentials |

Protect the root user. Avoid using it for daily work.

### Speaker notes

There are several identities to understand.

An IAM user is an identity created in an AWS account. It can have a password for console access or access keys for command-line tools and applications.

A group is a collection of IAM users. For example, we can create a Developers group and attach permissions to it. Each member receives those permissions.

A role works differently. It is not permanently tied to one person. A trusted user, application or AWS service can assume the role and receive temporary credentials. These credentials expire.

For people, AWS recommends federated access with temporary credentials. IAM Identity Center helps manage that access centrally.

The account also has a root user with very broad access. We should protect it and reserve it for tasks that require root access.

## Slide 5: How policies define permissions

### On the slide

- Action: what can be done?
- Resource: where can it be done?
- Condition: when does the rule apply?

### Speaker notes

Users and roles get their permissions through policies.

Most policies are written in JSON. They describe which actions are allowed or denied, which resources are involved, and any conditions that must be met.

For example, a policy can allow a role to read files from one S3 bucket. An S3 bucket is a container for stored objects, such as files.

Policies can be attached to identities, such as users and roles. Some resources, including S3 buckets, can also have their own policies.

So when we define access, we need to be specific about both the action and the resource.

## Slide 6: An example of an access decision

### On the slide

An application needs to read reports from S3.

| Request | Result in this example |
| --- | --- |
| Read a report | Allowed |
| Delete a report | Denied |

An explicit deny overrides an allow.

### Speaker notes

Let's use a simple example.

An application runs on an EC2 instance and needs to read reports from an S3 bucket.

We give the instance an IAM role. Its policy allows the application to read report files, but it does not grant permission to delete them.

Assume no other policies grant or restrict access in this example. Reading a report is allowed. Deleting a report is denied because there is no permission for that action.

If an applicable policy explicitly denies reading, that deny overrides the allow as well.

This illustrates the basic rule for ordinary IAM requests: access starts denied, an applicable allow is needed, and an explicit deny wins. Other permission limits can also restrict access.

## Slide 7: Managing access safely

### On the slide

- Protect root access and use MFA
- Prefer roles and temporary credentials
- Grant only the permissions needed
- Review and remove unused access

### Speaker notes

To manage access safely, we should follow a few habits.

First, protect the root user and use multi-factor authentication. MFA adds another check when signing in.

Second, prefer temporary credentials for people and applications. In our EC2 example, the application uses the instance role instead of storing permanent access keys in its code.

Third, apply least privilege. If an application only reads reports, it does not need permission to delete them.

Finally, review access regularly. Remove identities and credentials that are no longer needed. IAM Access Analyzer can also help us check policies and identify unwanted access.

## Slide 8: Thank you for your attention

### On the slide

Do you have any questions?

### Speaker notes

IAM helps us control who can access AWS resources and what they can do.

The main goal is to give each person or application the access it needs, and keep those permissions under review.

Thank you for your attention. Do you have any questions?

## Reference notes, not spoken

The structure follows the local Package Managers presentation: introduction, definition, purpose, main concepts, explanation of the workflow, practical example, and questions. Slide text is separate from speaker notes.

The original overview of managed and inline policies, permissions boundaries, SCPs and RCPs has been left out of the spoken script to keep the introduction focused. These topics can be covered during questions or in a longer presentation.

The access example assumes no other applicable grants, restrictions or service-specific requirements. It is a teaching example, not a complete guide to AWS policy evaluation. The default-deny explanation describes ordinary IAM requests and should not be read as a claim that the root user needs an IAM allow policy.

Official AWS references:

- [What is IAM?](https://docs.aws.amazon.com/IAM/latest/UserGuide/introduction.html)
- [IAM identities](https://docs.aws.amazon.com/IAM/latest/UserGuide/id.html)
- [Policies and permissions](https://docs.aws.amazon.com/IAM/latest/UserGuide/access_policies.html)
- [Policy evaluation logic](https://docs.aws.amazon.com/IAM/latest/UserGuide/reference_policies_evaluation-logic.html)
- [Security best practices](https://docs.aws.amazon.com/IAM/latest/UserGuide/best-practices.html)

The security recommendations and policy evaluation explanation were checked against the official AWS documentation on 8 October 2026.
