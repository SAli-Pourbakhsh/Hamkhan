<#
.SYNOPSIS
    HAMKHAN Phase 3 Automated End-to-End API Verification Script (TC-01 to TC-35)
    Compatible with both Windows PowerShell 5.1 and PowerShell 7+.
.EXAMPLE
    pwsh ./tests/verify_phase3.ps1 -BaseUrl http://localhost:5000
#>
param(
    [string]$BaseUrl = "http://localhost:5000"
)

$ErrorActionPreference = "Stop"
$passed = 0
$failed = 0

function Get-HeaderValue {
    param(
        [object]$Headers,
        [string]$Name
    )
    if ($null -eq $Headers) { return "" }
    foreach ($key in $Headers.Keys) {
        if ($key -ieq $Name) {
            $val = $Headers[$key]
            if ($val -is [System.Array]) { return ($val -join ";") }
            return "$val"
        }
    }
    return ""
}

function Invoke-Api {
    param(
        [string]$Method,
        [string]$Path,
        [int]$UserId = 0,
        [object]$Body = $null
    )
    $headers = @{}
    if ($UserId -gt 0) { $headers["X-Demo-User-Id"] = "$UserId" }
    $uri = "$BaseUrl$Path"
    $params = @{
        Method  = $Method
        Uri     = $uri
        Headers = $headers
    }
    if ($null -ne $Body) {
        $params["ContentType"] = "application/json; charset=utf-8"
        $params["Body"] = ($Body | ConvertTo-Json -Depth 10 -Compress)
    }
    try {
        $resp = Invoke-WebRequest @params -UseBasicParsing
        $json = $null
        try { $json = $resp.Content | ConvertFrom-Json } catch {}
        $ct = Get-HeaderValue -Headers $resp.Headers -Name "Content-Type"
        return @{ Status = [int]$resp.StatusCode; Body = $json; Raw = $resp.Content; ContentType = $ct; Headers = $resp.Headers }
    } catch {
        $status = 0
        $raw = ""

        # PowerShell 7+ provides ErrorDetails.Message directly
        if ($_.ErrorDetails -and $_.ErrorDetails.Message) {
            $raw = $_.ErrorDetails.Message
        }

        $webResp = $_.Exception.Response
        if ($null -ne $webResp) {
            try { $status = [int]$webResp.StatusCode } catch {}
            if ([string]::IsNullOrEmpty($raw)) {
                try {
                    if ($webResp.PSObject.Methods.Name -contains "GetResponseStream") {
                        $stream = $webResp.GetResponseStream()
                        if ($null -ne $stream) {
                            $reader = New-Object System.IO.StreamReader($stream)
                            $raw = $reader.ReadToEnd()
                            $reader.Close()
                        }
                    } elseif ($webResp.Content) {
                        $raw = $webResp.Content.ReadAsStringAsync().GetAwaiter().GetResult()
                    }
                } catch {}
            }
        } else {
            throw
        }

        $json = $null
        if (-not [string]::IsNullOrWhiteSpace($raw)) {
            try { $json = $raw | ConvertFrom-Json } catch {}
        }
        return @{ Status = $status; Body = $json; Raw = $raw; ContentType = ""; Headers = @{} }
    }
}

function Invoke-UploadPdf {
    param(
        [string]$Path,
        [int]$UserId,
        [string]$FileName,
        [byte[]]$Bytes,
        [string]$MediaType = "application/pdf"
    )
    Add-Type -AssemblyName System.Net.Http
    $client = New-Object System.Net.Http.HttpClient
    try {
        if ($UserId -gt 0) {
            $client.DefaultRequestHeaders.Add("X-Demo-User-Id", "$UserId")
        }
        $multipart = New-Object System.Net.Http.MultipartFormDataContent
        $fileContent = New-Object System.Net.Http.ByteArrayContent(,$Bytes)
        $fileContent.Headers.ContentType = [System.Net.Http.Headers.MediaTypeHeaderValue]::Parse($MediaType)
        $multipart.Add($fileContent, "file", $FileName)

        $resp = $client.PostAsync("$BaseUrl$Path", $multipart).GetAwaiter().GetResult()
        $raw = $resp.Content.ReadAsStringAsync().GetAwaiter().GetResult()
        $json = $null
        if (-not [string]::IsNullOrWhiteSpace($raw)) {
            try { $json = $raw | ConvertFrom-Json } catch {}
        }
        return @{ Status = [int]$resp.StatusCode; Body = $json; Raw = $raw }
    } finally {
        $client.Dispose()
    }
}

function Assert-Test {
    param([string]$Id, [string]$Name, [bool]$Condition, [string]$Details = "")
    if ($Condition) {
        $script:passed++
        Write-Host "[PASS] $Id - $Name" -ForegroundColor Green
    } else {
        $script:failed++
        Write-Host "[FAIL] $Id - $Name :: $Details" -ForegroundColor Red
    }
}

Write-Host "=== HAMKHAN Phase 3 Verification (TC-01..TC-35) against $BaseUrl ===" -ForegroundColor Cyan

# Ensure clean seed before starting
$null = Invoke-Api -Method "POST" -Path "/api/system/reset" -UserId 2

# TC-01: Health Check
$r = Invoke-Api -Method "GET" -Path "/api/system/health"
Assert-Test "TC-01" "Health check returns 200" ($r.Status -eq 200 -and $r.Body.success -eq $true) "Status=$($r.Status)"

# TC-02: Unauthenticated access -> 401
$r = Invoke-Api -Method "GET" -Path "/api/reading-list"
Assert-Test "TC-02" "Unauthenticated request returns 401" ($r.Status -eq 401 -and $r.Body.code -eq "UNAUTHORIZED") "Status=$($r.Status)"

# TC-03: Inactive user -> 403 ACCOUNT_INACTIVE (BR-02)
$r = Invoke-Api -Method "GET" -Path "/api/auth/me" -UserId 6
Assert-Test "TC-03" "Inactive user blocked with 403 ACCOUNT_INACTIVE (BR-02)" ($r.Status -eq 403 -and $r.Body.code -eq "ACCOUNT_INACTIVE") "Status=$($r.Status) Code=$($r.Body.code)"

# TC-04: Login with valid demo credentials (SC-01 / BR-01)
$r = Invoke-Api -Method "POST" -Path "/api/auth/login" -Body @{ email = "amirreza.kazemi@example.com"; password = "Hamkhan@1234" }
Assert-Test "TC-04" "Valid login returns 200 and Researcher role (BR-01)" ($r.Status -eq 200 -and $r.Body.data.role -eq "Researcher") "Status=$($r.Status)"

# TC-05: Register duplicate email -> 409 (BR-02)
$r = Invoke-Api -Method "POST" -Path "/api/auth/register" -Body @{
    fullName = "Dup User"; email = "amirreza.kazemi@example.com"; academicAffiliation = "Uni"; password = "Password@123"; confirmPassword = "Password@123"
}
Assert-Test "TC-05" "Duplicate email registration returns 409 (BR-02)" ($r.Status -eq 409 -and $r.Body.code -eq "DUPLICATE_EMAIL") "Status=$($r.Status)"

# TC-06: Researcher blocked from Admin endpoint -> 403 (BR-19)
$r = Invoke-Api -Method "GET" -Path "/api/admin/overview" -UserId 1
Assert-Test "TC-06" "Researcher blocked on /api/admin/overview with 403 (BR-19)" ($r.Status -eq 403 -and $r.Body.code -eq "FORBIDDEN") "Status=$($r.Status)"

# TC-07: Article Search with Server Pagination (NFR-05)
$r = Invoke-Api -Method "GET" -Path "/api/articles?page=1&pageSize=10" -UserId 1
Assert-Test "TC-07" "Article search returns server paged result (pageSize=10)" ($r.Status -eq 200 -and $r.Body.data.pageSize -eq 10 -and $r.Body.data.items.Count -le 10) "Status=$($r.Status)"

# TC-08: Duplicate DOI rejected with 409 (BR-03)
$r = Invoke-Api -Method "POST" -Path "/api/articles" -UserId 1 -Body @{
    title = "Duplicate DOI Test"; authors = @("Author One"); publicationYear = 2024; doi = "10.48550/arXiv.1706.03762"; categoryIds = @(1); personalPriority = "NORMAL"
}
Assert-Test "TC-08" "Duplicate DOI creation returns 409 DUPLICATE_DOI (BR-03)" ($r.Status -eq 409 -and $r.Body.code -eq "DUPLICATE_DOI") "Status=$($r.Status)"

# TC-09: Create new valid article -> 201 (BR-05 / BR-06)
$r = Invoke-Api -Method "POST" -Path "/api/articles" -UserId 1 -Body @{
    title = "Phase 3 Verification Paper"; authors = @("Researcher A"); publicationYear = 2025; doi = "10.9999/hamkhan.p3.test"; categoryIds = @(1); personalPriority = "HIGH"
}
$newArticleId = $r.Body.data.articleId
$newUaId = $r.Body.data.myEntry.userArticleId
Assert-Test "TC-09" "Create valid article returns 201 and adds to reading list (BR-05/BR-06)" ($r.Status -eq 201 -and $newArticleId -gt 0 -and $newUaId -gt 0) "Status=$($r.Status) ArtId=$newArticleId UaId=$newUaId"

# TC-10: Illegal status transition TO_READ -> COMPLETED rejected (BR-07)
$r = Invoke-Api -Method "PUT" -Path "/api/reading-list/$newUaId/status" -UserId 1 -Body @{ readingStatus = "COMPLETED" }
Assert-Test "TC-10" "Illegal transition TO_READ -> COMPLETED returns 400 (BR-07)" ($r.Status -eq 400 -and $r.Body.code -eq "INVALID_STATUS_TRANSITION") "Status=$($r.Status)"

# TC-11: Legal transitions TO_READ -> IN_PROGRESS -> COMPLETED (BR-07)
$r1 = Invoke-Api -Method "PUT" -Path "/api/reading-list/$newUaId/status" -UserId 1 -Body @{ readingStatus = "IN_PROGRESS" }
$r2 = Invoke-Api -Method "PUT" -Path "/api/reading-list/$newUaId/status" -UserId 1 -Body @{ readingStatus = "COMPLETED" }
Assert-Test "TC-11" "Legal transitions TO_READ -> IN_PROGRESS -> COMPLETED succeed (BR-07)" ($r1.Status -eq 200 -and $r2.Status -eq 200 -and $r2.Body.data.readingStatus -eq "COMPLETED") "S1=$($r1.Status) S2=$($r2.Status)"

# TC-12: Save Summary (BR-08) and Private Note (BR-09)
$rs = Invoke-Api -Method "PUT" -Path "/api/reading-list/$newUaId/summary" -UserId 1 -Body @{
    summaryTitle = "Test Summary"; contentText = "Detailed summary text for phase 3 verification."; keyFindings = @("Finding 1")
}
$rn = Invoke-Api -Method "POST" -Path "/api/reading-list/$newUaId/notes" -UserId 1 -Body @{
    noteText = "Strictly private note."; pageReference = 4
}
Assert-Test "TC-12" "Summary (BR-08) and private note (BR-09) saved successfully" ($rs.Status -eq 200 -and $rn.Status -eq 201) "Summary=$($rs.Status) Note=$($rn.Status)"

# TC-13: Private Notes isolation -> another researcher gets 403 (BR-09)
$r = Invoke-Api -Method "GET" -Path "/api/reading-list/$newUaId/notes" -UserId 3
Assert-Test "TC-13" "Other researcher blocked from private notes with 403 (BR-09)" ($r.Status -eq 403) "Status=$($r.Status)"

# TC-14: Self-share rejected -> 400 (BR-10)
$r = Invoke-Api -Method "POST" -Path "/api/shares" -UserId 1 -Body @{
    userArticleId = $newUaId; recipientUserId = 1; canViewMetadata = $true
}
Assert-Test "TC-14" "Self-share rejected with 400 SELF_SHARE_NOT_ALLOWED (BR-10)" ($r.Status -eq 400 -and $r.Body.code -eq "SELF_SHARE_NOT_ALLOWED") "Status=$($r.Status)"

# TC-15: Create valid share -> 201 and duplicate active share -> 409 (BR-10..BR-12)
$sh1 = Invoke-Api -Method "POST" -Path "/api/shares" -UserId 1 -Body @{
    userArticleId = $newUaId; recipientUserId = 3; canViewMetadata = $true; canViewArticleFile = $false; canViewSummary = $true; canComment = $true; canViewReadingProgress = $true
}
$newShareId = $sh1.Body.data.articleShareId
$sh2 = Invoke-Api -Method "POST" -Path "/api/shares" -UserId 1 -Body @{
    userArticleId = $newUaId; recipientUserId = 3; canViewMetadata = $true
}
Assert-Test "TC-15" "Create share succeeds (201) and duplicate active share rejected (409) (BR-10..BR-12)" ($sh1.Status -eq 201 -and $sh2.Status -eq 409) "S1=$($sh1.Status) S2=$($sh2.Status)"

# TC-16: Recipient adds comment (BR-15..BR-16) and 3-criteria review (BR-17); duplicate review -> 409
$c1 = Invoke-Api -Method "POST" -Path "/api/feedback/shares/$newShareId/comments" -UserId 3 -Body @{
    commentText = "Insightful methodology section."; isSectionSpecific = $true; targetSectionTitle = "Methodology"; targetPageNumber = 5
}
$rev1 = Invoke-Api -Method "POST" -Path "/api/feedback/shares/$newShareId/review" -UserId 3 -Body @{
    relevanceScore = 5; clarityScore = 4; methodologyScore = 5; qualitativeNote = "Strong paper."
}
$rev2 = Invoke-Api -Method "POST" -Path "/api/feedback/shares/$newShareId/review" -UserId 3 -Body @{
    relevanceScore = 3; clarityScore = 3; methodologyScore = 3
}
Assert-Test "TC-16" "Comment (201), first review (201), duplicate review blocked (409) (BR-15..BR-17)" ($c1.Status -eq 201 -and $rev1.Status -eq 201 -and $rev2.Status -eq 409) "C=$($c1.Status) R1=$($rev1.Status) R2=$($rev2.Status)"

# TC-17: Revoke share -> subsequent comment blocked with 403 SHARE_REVOKED (BR-13 / BR-14)
$revk = Invoke-Api -Method "PUT" -Path "/api/shares/$newShareId/revoke" -UserId 1
$cAfter = Invoke-Api -Method "POST" -Path "/api/feedback/shares/$newShareId/comments" -UserId 3 -Body @{
    commentText = "Should fail after revoke"; isSectionSpecific = $false
}
Assert-Test "TC-17" "Revoke share succeeds (200) and blocks new comments (403) (BR-13/BR-14)" ($revk.Status -eq 200 -and $cAfter.Status -eq 403 -and $cAfter.Body.code -eq "SHARE_REVOKED") "Rev=$($revk.Status) After=$($cAfter.Status)"

# TC-18: Admin overview returns aggregate stats (BR-19)
$r = Invoke-Api -Method "GET" -Path "/api/admin/overview" -UserId 2
Assert-Test "TC-18" "Admin overview returns 200 with totals (BR-19)" ($r.Status -eq 200 -and $r.Body.data.totalUsers -ge 6) "Status=$($r.Status)"

# TC-19: Admin self-deactivation blocked -> 400 CANNOT_DEACTIVATE_SELF (BR-19)
$r = Invoke-Api -Method "PUT" -Path "/api/admin/users/2/toggle-active" -UserId 2
Assert-Test "TC-19" "Admin self-deactivation blocked with 400 CANNOT_DEACTIVATE_SELF (BR-19)" ($r.Status -eq 400 -and $r.Body.code -eq "CANNOT_DEACTIVATE_SELF") "Status=$($r.Status) Code=$($r.Body.code)"

# TC-20: Admin create & delete empty category with empty body (BR-19)
$catAdd = Invoke-Api -Method "POST" -Path "/api/admin/categories" -UserId 2 -Body @{
    name = "Temp Category"; slug = "temp-p3-cat"; description = "Test"; isActive = $true
}
$catId = $catAdd.Body.data.categoryId
$catDel = Invoke-Api -Method "DELETE" -Path "/api/admin/categories/$catId" -UserId 2
Assert-Test "TC-20" "Admin category create (201) and empty-body delete (200) succeed (BR-19)" ($catAdd.Status -eq 201 -and $catDel.Status -eq 200) "Add=$($catAdd.Status) Del=$($catDel.Status)"

# TC-21: All 5 Admin Reports RPT-01..RPT-05 return 200 (BR-19)
$rptOk = $true
foreach ($code in @("RPT-01", "RPT-02", "RPT-03", "RPT-04", "RPT-05")) {
    $rr = Invoke-Api -Method "GET" -Path "/api/admin/reports/${code}?time=ALL" -UserId 2
    if ($rr.Status -ne 200) { $rptOk = $false }
}
Assert-Test "TC-21" "All 5 admin reports (RPT-01..RPT-05) return 200 (BR-19)" $rptOk "Report check failed"

# TC-22: Admin export is sanitized (BR-19: personalNotes and summaries empty)
$exp = Invoke-Api -Method "GET" -Path "/api/system/export" -UserId 2
Assert-Test "TC-22" "Admin export returns 200 with empty personalNotes & summaries (BR-19)" ($exp.Status -eq 200 -and $exp.Body.personalNotes.Count -eq 0 -and $exp.Body.summaries.Count -eq 0) "Status=$($exp.Status)"

# TC-23: Admin blocked from reading another user's private notes -> 403 (BR-09 / BR-19)
$r = Invoke-Api -Method "GET" -Path "/api/reading-list/$newUaId/notes" -UserId 2
Assert-Test "TC-23" "Admin blocked from user private notes with 403 (BR-09/BR-19)" ($r.Status -eq 403 -and $r.Body.code -eq "FORBIDDEN_PRIVATE_NOTE") "Status=$($r.Status) Code=$($r.Body.code)"

# TC-24: PDF Upload Magic Bytes (BR-20): fake PDF -> 400, valid %PDF-1.4 -> 201, owner download -> 200, unauthorized download -> 403
$fakeBytes = [System.Text.Encoding]::ASCII.GetBytes("This is plain text pretending to be a PDF.")
$upFake = Invoke-UploadPdf -Path "/api/attachments/articles/$newArticleId" -UserId 1 -FileName "fake.pdf" -Bytes $fakeBytes
$validPdfBytes = [System.Text.Encoding]::ASCII.GetBytes("%PDF-1.4`n1 0 obj`n<< /Type /Catalog >>`nendobj`n%%EOF`n")
$upReal = Invoke-UploadPdf -Path "/api/attachments/articles/$newArticleId" -UserId 1 -FileName "real.pdf" -Bytes $validPdfBytes
$attId = $upReal.Body.data.attachmentId
$dlOwner = Invoke-Api -Method "GET" -Path "/api/attachments/$attId/download" -UserId 1
$dlUnauth = Invoke-Api -Method "GET" -Path "/api/attachments/$attId/download" -UserId 4
Assert-Test "TC-24" "PDF Magic Bytes (400 fake, 201 real) + download auth (200 owner, 403 other) (BR-20)" ($upFake.Status -eq 400 -and $upReal.Status -eq 201 -and $dlOwner.Status -eq 200 -and $dlUnauth.Status -eq 403) "Fake=$($upFake.Status) Real=$($upReal.Status) Owner=$($dlOwner.Status) Unauth=$($dlUnauth.Status)"

# TC-25: Delete category with linked article: without replacement -> 400, with replacement -> 200 & preserves assignedAt (BR-19)
$cTemp = Invoke-Api -Method "POST" -Path "/api/admin/categories" -UserId 2 -Body @{
    name = "Reassign Test Cat"; slug = "reassign-test-cat"; description = "Temp"; isActive = $true
}
$tempCatId = $cTemp.Body.data.categoryId
$artCat = Invoke-Api -Method "POST" -Path "/api/articles" -UserId 1 -Body @{
    title = "Category Reassignment Paper"; authors = @("Tester B"); publicationYear = 2025; doi = "10.9999/hamkhan.reassign.test"; categoryIds = @($tempCatId); personalPriority = "NORMAL"
}
$reassignArtId = $artCat.Body.data.articleId
$expBefore = Invoke-Api -Method "GET" -Path "/api/system/export" -UserId 2
$origLink = $expBefore.Body.articleCategories | Where-Object { $_.articleId -eq $reassignArtId -and $_.categoryId -eq $tempCatId } | Select-Object -First 1
$origAssignedAt = $origLink.assignedAt

$delNoRep = Invoke-Api -Method "DELETE" -Path "/api/admin/categories/$tempCatId" -UserId 2
$delWithRep = Invoke-Api -Method "DELETE" -Path "/api/admin/categories/$tempCatId" -UserId 2 -Body @{ replacementCategoryId = 1 }
$expAfter = Invoke-Api -Method "GET" -Path "/api/system/export" -UserId 2
$newLink = $expAfter.Body.articleCategories | Where-Object { $_.articleId -eq $reassignArtId -and $_.categoryId -eq 1 } | Select-Object -First 1
$preservedAt = ($null -ne $newLink -and $newLink.assignedAt -eq $origAssignedAt)
Assert-Test "TC-25" "Category safe delete requires replacement (400), reassigns (200) & preserves assignedAt (BR-19)" ($delNoRep.Status -eq 400 -and $delWithRep.Status -eq 200 -and $preservedAt) "NoRep=$($delNoRep.Status) WithRep=$($delWithRep.Status) Preserved=$preservedAt"

# TC-26: Delete personal reading list entry -> 200 while reference article remains 200 (BR-18)
$delUa = Invoke-Api -Method "DELETE" -Path "/api/reading-list/$newUaId" -UserId 1
$artStillThere = Invoke-Api -Method "GET" -Path "/api/articles/$newArticleId" -UserId 1
Assert-Test "TC-26" "Deleting personal UserArticle (200) keeps reference Article (200) (BR-18)" ($delUa.Status -eq 200 -and $artStillThere.Status -eq 200) "DelUa=$($delUa.Status) Art=$($artStillThere.Status)"

# TC-27: Invalid password login returns 401 INVALID_CREDENTIALS (records LOGIN_FAILED audit event)
$badLogin = Invoke-Api -Method "POST" -Path "/api/auth/login" -Body @{ email = "amirreza.kazemi@example.com"; password = "WrongPassword@999" }
Assert-Test "TC-27" "Invalid login returns 401 INVALID_CREDENTIALS" ($badLogin.Status -eq 401 -and $badLogin.Body.code -eq "INVALID_CREDENTIALS") "Status=$($badLogin.Status) Code=$($badLogin.Body.code)"

# TC-28: Security Headers Middleware present on GET /api/system/health
$secResp = Invoke-Api -Method "GET" -Path "/api/system/health"
$hNosniff = Get-HeaderValue -Headers $secResp.Headers -Name "X-Content-Type-Options"
$hFrame = Get-HeaderValue -Headers $secResp.Headers -Name "X-Frame-Options"
$hReferrer = Get-HeaderValue -Headers $secResp.Headers -Name "Referrer-Policy"
Assert-Test "TC-28" "Security headers present (nosniff, DENY, Referrer-Policy)" ($secResp.Status -eq 200 -and $hNosniff -eq "nosniff" -and $hFrame -eq "DENY" -and -not [string]::IsNullOrWhiteSpace($hReferrer)) "Nosniff=$hNosniff Frame=$hFrame Referrer=$hReferrer"

# TC-29: Admin CSV Export (200 text/csv for Admin, 403 for Researcher, 404 for unknown code)
$csvAdmin = Invoke-Api -Method "GET" -Path "/api/admin/reports/RPT-01/export?time=ALL" -UserId 2
$csvRes = Invoke-Api -Method "GET" -Path "/api/admin/reports/RPT-01/export?time=ALL" -UserId 1
$csvMissing = Invoke-Api -Method "GET" -Path "/api/admin/reports/RPT-99/export?time=ALL" -UserId 2
$csvOk = ($csvAdmin.Status -eq 200 -and $csvAdmin.ContentType -like "*text/csv*" -and $csvRes.Status -eq 403 -and $csvMissing.Status -eq 404)
Assert-Test "TC-29" "Admin report CSV export (200 text/csv, 403 Researcher, 404 RPT-99)" $csvOk "Admin=$($csvAdmin.Status) CT=$($csvAdmin.ContentType) Res=$($csvRes.Status) Missing=$($csvMissing.Status)"

# TC-30: Operational Audit Log (200 non-empty & privacy-safe for Admin, 403 for Researcher)
$auditAdmin = Invoke-Api -Method "GET" -Path "/api/admin/audit-logs?limit=10" -UserId 2
$auditRes = Invoke-Api -Method "GET" -Path "/api/admin/audit-logs?limit=10" -UserId 1
$auditRaw = "$($auditAdmin.Raw)"
$privacySafe = ($auditRaw -notlike "*Strictly private note.*" -and $auditRaw -notlike "*Detailed summary text for phase 3 verification.*")
$auditCount = 0
if ($auditAdmin.Body -and $auditAdmin.Body.data) { $auditCount = @($auditAdmin.Body.data).Count }
Assert-Test "TC-30" "Operational audit log returns 200 non-empty privacy-safe array for Admin and 403 for Researcher" ($auditAdmin.Status -eq 200 -and $auditCount -gt 0 -and $privacySafe -and $auditRes.Status -eq 403) "Admin=$($auditAdmin.Status) Count=$auditCount PrivacySafe=$privacySafe Res=$($auditRes.Status)"

# TC-31 (BUG-01): Article search ?query= filters results accurately
$artSearch = Invoke-Api -Method "GET" -Path "/api/articles?query=Entity%20Framework" -UserId 1
$artTotal = if ($artSearch.Body -and $artSearch.Body.data) { [int]$artSearch.Body.data.totalCount } else { 0 }
Assert-Test "TC-31" "Article search query filter returns 1..3 matching items (BUG-01)" ($artSearch.Status -eq 200 -and $artTotal -ge 1 -and $artTotal -le 3) "Status=$($artSearch.Status) Total=$artTotal"

# TC-32 (BUG-03): Admin user search ?query= filters results accurately
$usrSearch = Invoke-Api -Method "GET" -Path "/api/admin/users?query=reza.hosseini" -UserId 2
$usrTotal = if ($usrSearch.Body -and $usrSearch.Body.data) { [int]$usrSearch.Body.data.totalCount } else { 0 }
$usrEmailMatch = $false
if ($usrSearch.Body -and $usrSearch.Body.data -and $usrSearch.Body.data.items -and @($usrSearch.Body.data.items).Count -ge 1) {
    $usrEmailMatch = ("$(@($usrSearch.Body.data.items)[0].email)" -like "*reza*")
}
Assert-Test "TC-32" "Admin user search query=reza.hosseini returns 1 matching user (BUG-03)" ($usrSearch.Status -eq 200 -and $usrTotal -eq 1 -and $usrEmailMatch) "Status=$($usrSearch.Status) Total=$usrTotal EmailMatch=$usrEmailMatch"

# TC-33 (BUG-02): Change password rejects oldPassword key (400) and accepts currentPassword (200)
$pwdBad = Invoke-Api -Method "POST" -Path "/api/auth/change-password" -UserId 3 -Body @{ oldPassword = "Hamkhan@1234"; newPassword = "TempPass@2026"; confirmPassword = "TempPass@2026" }
$pwdGood = Invoke-Api -Method "POST" -Path "/api/auth/change-password" -UserId 3 -Body @{ currentPassword = "Hamkhan@1234"; newPassword = "TempPass@2026"; confirmPassword = "TempPass@2026" }
Assert-Test "TC-33" "Change password rejects oldPassword (400) and succeeds with currentPassword (200) (BUG-02)" ($pwdBad.Status -eq 400 -and $pwdGood.Status -eq 200) "Bad=$($pwdBad.Status) Good=$($pwdGood.Status)"

# TC-34 (BUG-11): Recipients exclude Administrator and sharing with Admin returns 400 RECIPIENT_INVALID_ROLE
$recRes = Invoke-Api -Method "GET" -Path "/api/auth/recipients" -UserId 1
$hasAdminRec = $false
if ($recRes.Body -and $recRes.Body.data) {
    foreach ($u in @($recRes.Body.data)) {
        if ($u.role -eq "Administrator") { $hasAdminRec = $true }
    }
}
$rlForShare = Invoke-Api -Method "GET" -Path "/api/reading-list" -UserId 1
$sampleUaId = if ($rlForShare.Body -and $rlForShare.Body.data -and @($rlForShare.Body.data).Count -gt 0) { [int]@($rlForShare.Body.data)[0].userArticleId } else { 1 }
$shAdmin = Invoke-Api -Method "POST" -Path "/api/shares" -UserId 1 -Body @{ userArticleId = $sampleUaId; recipientUserId = 2; canViewMetadata = $true }
Assert-Test "TC-34" "Recipients exclude Admin and share to Admin returns 400 RECIPIENT_INVALID_ROLE (BUG-11)" ($recRes.Status -eq 200 -and -not $hasAdminRec -and $shAdmin.Status -eq 400 -and $shAdmin.Body.code -eq "RECIPIENT_INVALID_ROLE") "RecStatus=$($recRes.Status) HasAdmin=$hasAdminRec ShStatus=$($shAdmin.Status) ShCode=$($shAdmin.Body.code)"

# TC-35: Reset demo data cleanly
$r = Invoke-Api -Method "POST" -Path "/api/system/reset" -UserId 2
Assert-Test "TC-35" "System reset restores clean seed state (200)" ($r.Status -eq 200 -and $r.Body.data.reset -eq $true) "Status=$($r.Status)"

Write-Host ""
Write-Host "=== Summary: $passed Passed / $failed Failed ===" -ForegroundColor Cyan
if ($failed -gt 0) { exit 1 }
exit 0
