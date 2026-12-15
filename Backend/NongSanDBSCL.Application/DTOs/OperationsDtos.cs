namespace NongSanDBSCL.Application.DTOs;

public sealed record CreateViolationRequest(Guid CooperativeId, Guid? BatchId, string Reason);
public sealed record ResolveViolationRequest(string ResolutionNote, bool Dismissed = false, bool RecallBatch = false);
public sealed record RecallBatchRequest(string Reason);