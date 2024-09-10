/** @type {import('sequelize-cli').Migration} */
module.exports = {
  up: async (queryInterface: any, Sequelize: any) => {
    // Add  assignee columns
    await queryInterface.addColumn('Candidates', 'owner', {
      type: Sequelize.STRING,
      allowNull: true,
    });
    await queryInterface.addColumn('Applications', 'owner', {
      type: Sequelize.STRING,
      allowNull: true,
    });

    // Set the value of  assignee to createdBy
    await queryInterface.sequelize.query(`
        UPDATE "Candidates"
        SET "owner" = "createdBy"
      `);

    await queryInterface.sequelize.query(`
        UPDATE "Applications"
        SET "owner" = "createdBy"
      `);
  },

  down: async (queryInterface: any, Sequelize: any) => {
    // Remove ownedBy and assignee columns
    await queryInterface.removeColumn('Candidates', 'owner');
    await queryInterface.removeColumn('Applications', 'owner');
  },
};
