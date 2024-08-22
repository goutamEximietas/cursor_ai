'use strict';
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface: any, Sequelize: any) {
    await queryInterface.addColumn('BusinessUnits', 'tempEmailStorage', {
      type: Sequelize.ARRAY(Sequelize.STRING),
      allowNull: false,
      defaultValue: [],
    });

    await queryInterface.sequelize.query(`
      UPDATE "BusinessUnits"
      SET "tempEmailStorage" = ARRAY["email"]
    `);
    await queryInterface.removeColumn('BusinessUnits', 'email');
    await queryInterface.renameColumn(
      'BusinessUnits',
      'tempEmailStorage',
      'email',
    );
  },

  async down(queryInterface: any, Sequelize: any) {
    await queryInterface.addColumn('BusinessUnits', 'tempEmailStorage', {
      type: Sequelize.STRING,
      allowNull: true,
    });

    await queryInterface.sequelize.query(`
            UPDATE "BusinessUnits"
            SET "tempEmailStorage" = CASE
              WHEN "email" IS NOT NULL AND array_length("email", 1) > 0 THEN "email"[1]
              ELSE NULL
            END
          `);

    await queryInterface.removeColumn('BusinessUnits', 'email');
    await queryInterface.renameColumn(
      'BusinessUnits',
      'tempEmailStorage',
      'email',
    );
  },
};
