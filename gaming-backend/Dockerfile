# Multi-stage build for the ASP.NET Core backend (modular monolith).
FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build
WORKDIR /src

# Copy only the .csproj files first so `dotnet restore` is cached across
# rebuilds that only change source files, not project references.
COPY GamingBackend.sln ./
COPY src/Api/GamingBackend.Api/GamingBackend.Api.csproj src/Api/GamingBackend.Api/
COPY src/Shared/GamingBackend.Shared.Common/GamingBackend.Shared.Common.csproj src/Shared/GamingBackend.Shared.Common/
COPY src/Shared/GamingBackend.Shared.Infrastructure/GamingBackend.Shared.Infrastructure.csproj src/Shared/GamingBackend.Shared.Infrastructure/
COPY src/Modules/Identity/GamingBackend.Modules.Identity.Domain/GamingBackend.Modules.Identity.Domain.csproj src/Modules/Identity/GamingBackend.Modules.Identity.Domain/
COPY src/Modules/Identity/GamingBackend.Modules.Identity.Application/GamingBackend.Modules.Identity.Application.csproj src/Modules/Identity/GamingBackend.Modules.Identity.Application/
COPY src/Modules/Identity/GamingBackend.Modules.Identity.Infrastructure/GamingBackend.Modules.Identity.Infrastructure.csproj src/Modules/Identity/GamingBackend.Modules.Identity.Infrastructure/
COPY src/Modules/Cricket/GamingBackend.Modules.Cricket.Application/GamingBackend.Modules.Cricket.Application.csproj src/Modules/Cricket/GamingBackend.Modules.Cricket.Application/
COPY src/Modules/Cricket/GamingBackend.Modules.Cricket.Infrastructure/GamingBackend.Modules.Cricket.Infrastructure.csproj src/Modules/Cricket/GamingBackend.Modules.Cricket.Infrastructure/

RUN dotnet restore src/Api/GamingBackend.Api/GamingBackend.Api.csproj

COPY . .
RUN dotnet publish src/Api/GamingBackend.Api/GamingBackend.Api.csproj -c Release -o /app/publish --no-restore

FROM mcr.microsoft.com/dotnet/aspnet:8.0 AS runtime
WORKDIR /app
COPY --from=build /app/publish .

ENV ASPNETCORE_URLS=http://+:8080
EXPOSE 8080

ENTRYPOINT ["dotnet", "GamingBackend.Api.dll"]
