using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using NongSanDBSCL.Domain.Enums;
using NongSanDBSCL.Domain.Interfaces;

namespace NongSanDBSCL.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public sealed class CooperativesController(ICooperativeRepository coops) : ControllerBase
{
    [HttpGet("/api/provinces")]
    [AllowAnonymous]
    public IActionResult GetProvinces()
    {
        var list = Enum.GetValues<MekongProvince>()
            .Select(p => new { id = (int)p, code = p.ToString() });
        return Ok(list);
    }

    [HttpGet]
    [AllowAnonymous]
    public async Task<IActionResult> GetAll([FromQuery] MekongProvince? province, CancellationToken ct)
    {
        var list = await coops.GetByProvinceAsync(province, ct);
        return Ok(list.Select(c => new
        {
            c.Id,
            c.Name,
            provinceId = (int)c.Province,
            province = c.Province.ToString(),
            c.Address
        }));
    }
}