# Stage 1: Build & Publish
FROM mcr.microsoft.com/dotnet/sdk:11.0 AS build
WORKDIR /src

COPY NongSanDBSCL.Domain/NongSanDBSCL.Domain.csproj NongSanDBSCL.Domain/
COPY NongSanDBSCL.Application/NongSanDBSCL.Application.csproj NongSanDBSCL.Application/
COPY NongSanDBSCL.Infrastructure/NongSanDBSCL.Infrastructure.csproj NongSanDBSCL.Infrastructure/
COPY NongSanDBSCL.API/NongSanDBSCL.API.csproj NongSanDBSCL.API/
RUN dotnet restore NongSanDBSCL.API/NongSanDBSCL.API.csproj

COPY . .
RUN dotnet publish NongSanDBSCL.API/NongSanDBSCL.API.csproj -c Release -o /app/publish --no-restore

# Stage 2: Runtime
FROM mcr.microsoft.com/dotnet/aspnet:11.0 AS runtime
WORKDIR /app
COPY --from=build /app/publish .

ENV ASPNETCORE_URLS=http://+:8080
EXPOSE 8080
ENTRYPOINT ["dotnet", "NongSanDBSCL.API.dll"]
